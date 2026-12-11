-- KBYOU core schema
-- Design rules:
--  * Every exposed table has RLS enabled.
--  * Sensitive state changes (joining, approving, buddy matching, moderation) go through
--    SECURITY DEFINER functions. Direct table writes for those tables are not granted by policy.
--  * Triggers reject privileged column changes when the caller is a Data API role
--    (current_user in authenticated/anon). Definer functions run as the owner and pass.

create extension if not exists pgcrypto with schema extensions;

-- ───────────────────────── enums ─────────────────────────
create type public.member_type as enum ('student', 'teacher', 'staff');
create type public.app_role as enum ('moderator', 'admin');
create type public.activity_category as enum (
  'sports', 'gaming', 'music', 'social', 'food', 'education',
  'language_exchange', 'creative', 'volunteering', 'campus_life'
);
create type public.activity_status as enum ('published', 'cancelled', 'completed');
create type public.university_approval as enum ('not_required', 'pending', 'approved', 'rejected');
create type public.join_status as enum ('pending', 'approved', 'rejected', 'withdrawn', 'removed');
create type public.buddy_status as enum ('pending', 'accepted', 'declined', 'cancelled');
create type public.group_size_pref as enum ('small', 'medium', 'large', 'any');
create type public.report_target as enum ('user', 'activity', 'message');
create type public.report_status as enum ('open', 'resolved', 'dismissed');
create type public.notification_type as enum (
  'join_request_submitted', 'join_request_received', 'join_request_approved',
  'join_request_rejected', 'buddy_request_received', 'buddy_match',
  'activity_updated', 'activity_cancelled', 'participant_removed',
  'organizer_verified', 'university_approval_changed'
);

-- ───────────────────────── helpers ─────────────────────────
create or replace function public.is_api_caller() returns boolean
language sql stable as $$ select current_user in ('authenticated', 'anon') $$;

create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$ begin new.updated_at := now(); return new; end $$;

-- ───────────────────────── profiles ─────────────────────────
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(btrim(display_name)) between 1 and 60),
  member_type public.member_type not null default 'student',
  faculty text check (faculty is null or char_length(faculty) <= 80),
  major text check (major is null or char_length(major) <= 80),
  academic_year smallint check (academic_year is null or academic_year between 1 and 8),
  avatar_path text check (avatar_path is null or char_length(avatar_path) <= 300),
  bio text check (bio is null or char_length(bio) <= 280),
  ui_language text not null default 'en' check (ui_language in ('en', 'th')),
  onboarded boolean not null default false,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint academic_year_students_only check (member_type = 'student' or academic_year is null)
);

-- Student IDs live apart from profiles so they can never leak through profile reads.
create table public.private_identity (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  student_id text unique check (student_id is null or student_id ~ '^[A-Za-z0-9-]{5,20}$'),
  updated_at timestamptz not null default now()
);

create table public.user_roles (
  user_id uuid not null references public.profiles (id) on delete cascade,
  role public.app_role not null,
  granted_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  primary key (user_id, role)
);

create table public.comfort_prefs (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  categories public.activity_category[] not null default '{}',
  languages text[] not null default '{}' check (cardinality(languages) <= 8),
  group_size public.group_size_pref not null default 'any',
  availability text[] not null default '{}'
    check (availability <@ array['weekday_morning','weekday_afternoon','weekday_evening','weekend']::text[]),
  beginner_friendly_only boolean not null default false,
  mbti text check (mbti is null or mbti ~ '^[EI][SN][TF][JP]$'),
  zodiac text check (zodiac is null or zodiac in ('aries','taurus','gemini','cancer','leo','virgo','libra','scorpio','sagittarius','capricorn','aquarius','pisces')),
  share_mbti boolean not null default false,
  share_zodiac boolean not null default false,
  discoverable boolean not null default true,
  updated_at timestamptz not null default now()
);

create or replace function public.has_role(uid uuid, r public.app_role) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = uid and role = r)
$$;

create or replace function public.is_moderator() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = auth.uid() and role in ('moderator','admin'))
$$;

-- New auth user → profile + prefs + identity row.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_name text := coalesce(nullif(btrim(new.raw_user_meta_data ->> 'display_name'), ''), split_part(new.email, '@', 1));
  v_type public.member_type := coalesce(nullif(new.raw_user_meta_data ->> 'member_type', '')::public.member_type, 'student');
begin
  insert into public.profiles (id, display_name, member_type, is_demo)
  values (new.id, left(v_name, 60), v_type, coalesce((new.raw_user_meta_data ->> 'is_demo')::boolean, false));
  insert into public.comfort_prefs (user_id) values (new.id);
  insert into public.private_identity (user_id) values (new.id);
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.guard_profile() returns trigger
language plpgsql as $$
begin
  if public.is_api_caller() then
    new.id := old.id;
    new.is_demo := old.is_demo;
    new.created_at := old.created_at;
  end if;
  return new;
end $$;
create trigger profiles_guard before update on public.profiles for each row execute function public.guard_profile();
create trigger profiles_touch before update on public.profiles for each row execute function public.touch_updated_at();
create trigger prefs_touch before update on public.comfort_prefs for each row execute function public.touch_updated_at();
create trigger identity_touch before update on public.private_identity for each row execute function public.touch_updated_at();

-- ───────────────────────── clubs & organizers ─────────────────────────
create table public.clubs (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(name) between 2 and 80),
  description text check (description is null or char_length(description) <= 500),
  source_url text,
  is_official boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.organizers (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  club_id uuid references public.clubs (id) on delete set null,
  title text check (title is null or char_length(title) <= 80),
  verified boolean not null default false,
  verification_requested_at timestamptz,
  verified_by uuid references public.profiles (id),
  verified_at timestamptz,
  created_at timestamptz not null default now()
);

create or replace function public.guard_organizer() returns trigger
language plpgsql as $$
begin
  if public.is_api_caller() then
    if tg_op = 'INSERT' then
      new.verified := false; new.verified_by := null; new.verified_at := null;
    else
      new.verified := old.verified; new.verified_by := old.verified_by; new.verified_at := old.verified_at;
      new.user_id := old.user_id;
    end if;
  end if;
  return new;
end $$;
create trigger organizers_guard before insert or update on public.organizers for each row execute function public.guard_organizer();

-- ───────────────────────── activities ─────────────────────────
create table public.activities (
  id uuid primary key default gen_random_uuid(),
  organizer_id uuid not null references public.profiles (id) on delete cascade,
  club_id uuid references public.clubs (id) on delete set null,
  title text not null check (char_length(btrim(title)) between 3 and 90),
  category public.activity_category not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  location text not null check (char_length(btrim(location)) between 2 and 120),
  description text not null check (char_length(btrim(description)) between 10 and 2000),
  capacity integer not null check (capacity between 2 and 500),
  approved_count integer not null default 0 check (approved_count >= 0),
  languages text[] not null check (cardinality(languages) between 1 and 6),
  cover_path text check (cover_path is null or char_length(cover_path) <= 300),
  beginner_friendly boolean not null default false,
  requires_university_approval boolean not null default false,
  university_approval public.university_approval not null default 'not_required',
  status public.activity_status not null default 'published',
  is_hidden boolean not null default false,
  hidden_reason text,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ends_after_start check (ends_at > starts_at),
  constraint duration_reasonable check (ends_at - starts_at <= interval '3 days'),
  constraint within_capacity check (approved_count <= capacity)
);
create index activities_starts_idx on public.activities (starts_at) where status = 'published' and not is_hidden;
create index activities_organizer_idx on public.activities (organizer_id);

create or replace function public.guard_activity() returns trigger
language plpgsql security invoker as $$
declare v_recent int;
begin
  if not public.is_api_caller() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if new.organizer_id is distinct from auth.uid() then
      raise exception 'You can only create activities as yourself' using errcode = '42501';
    end if;
    if new.starts_at < now() then
      raise exception 'Start time must be in the future' using errcode = '22023';
    end if;
    if new.starts_at > now() + interval '180 days' then
      raise exception 'Activities can be scheduled up to 180 days ahead' using errcode = '22023';
    end if;
    select count(*) into v_recent from public.activities
      where organizer_id = auth.uid() and created_at > now() - interval '24 hours';
    if v_recent >= 5 then
      raise exception 'Limit reached: 5 new activities per 24 hours' using errcode = 'P0001';
    end if;
    new.approved_count := 0;
    new.status := 'published';
    new.is_hidden := false;
    new.hidden_reason := null;
    new.is_demo := false;
    new.university_approval := case when new.requires_university_approval then 'pending' else 'not_required' end;
  else
    -- Organizers may edit content, never moderation or counters.
    new.id := old.id;
    new.organizer_id := old.organizer_id;
    new.approved_count := old.approved_count;
    new.is_hidden := old.is_hidden;
    new.hidden_reason := old.hidden_reason;
    new.is_demo := old.is_demo;
    new.created_at := old.created_at;
    new.status := old.status;              -- use cancel_activity()
    new.university_approval := old.university_approval;
    if new.requires_university_approval and not old.requires_university_approval then
      new.university_approval := 'pending';
    elsif not new.requires_university_approval then
      new.university_approval := 'not_required';
    end if;
    if new.capacity < old.approved_count then
      raise exception 'Capacity cannot be lower than approved participants (%)', old.approved_count using errcode = '22023';
    end if;
  end if;
  return new;
end $$;
create trigger activities_guard before insert or update on public.activities for each row execute function public.guard_activity();
create trigger activities_touch before update on public.activities for each row execute function public.touch_updated_at();

-- ───────────────────────── joining ─────────────────────────
create table public.activity_join_requests (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null references public.activities (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  message text check (message is null or char_length(message) <= 280),
  looking_for_buddy boolean not null default false,
  status public.join_status not null default 'pending',
  decided_by uuid references public.profiles (id),
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  unique (activity_id, user_id)
);
create index join_requests_user_idx on public.activity_join_requests (user_id);

create table public.participations (
  activity_id uuid not null references public.activities (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null default 'participant' check (role in ('organizer', 'participant')),
  joined_at timestamptz not null default now(),
  primary key (activity_id, user_id)
);
create index participations_user_idx on public.participations (user_id);

-- ───────────────────────── buddies ─────────────────────────
create table public.buddy_requests (
  id uuid primary key default gen_random_uuid(),
  from_user uuid not null references public.profiles (id) on delete cascade,
  to_user uuid not null references public.profiles (id) on delete cascade,
  activity_id uuid references public.activities (id) on delete set null,
  message text check (message is null or char_length(message) <= 280),
  status public.buddy_status not null default 'pending',
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  check (from_user <> to_user)
);
create unique index buddy_requests_one_pending on public.buddy_requests
  (least(from_user, to_user), greatest(from_user, to_user)) where status = 'pending';

create table public.buddy_matches (
  user_a uuid not null references public.profiles (id) on delete cascade,
  user_b uuid not null references public.profiles (id) on delete cascade,
  activity_id uuid references public.activities (id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (user_a, user_b),
  check (user_a < user_b)
);

-- ───────────────────────── chat ─────────────────────────
create table public.chat_groups (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null unique references public.activities (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.chat_members (
  group_id uuid not null references public.chat_groups (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null default 'member' check (role in ('organizer', 'member')),
  joined_at timestamptz not null default now(),
  last_read_at timestamptz,
  primary key (group_id, user_id)
);
create index chat_members_user_idx on public.chat_members (user_id);

create table public.messages (
  id bigint generated always as identity primary key,
  group_id uuid not null references public.chat_groups (id) on delete cascade,
  sender_id uuid not null references public.profiles (id) on delete cascade,
  body text not null default '' check (char_length(body) <= 2000),
  has_attachment boolean not null default false,
  is_hidden boolean not null default false,
  created_at timestamptz not null default now(),
  check (has_attachment or char_length(btrim(body)) >= 1)
);
create index messages_group_idx on public.messages (group_id, created_at desc);

create table public.message_attachments (
  id uuid primary key default gen_random_uuid(),
  message_id bigint not null references public.messages (id) on delete cascade,
  group_id uuid not null references public.chat_groups (id) on delete cascade,
  storage_path text not null unique,
  file_name text not null check (char_length(file_name) <= 200),
  mime_type text not null check (mime_type in (
    'image/jpeg','image/png','image/webp','image/gif','application/pdf','video/mp4','video/webm')),
  size_bytes integer not null check (size_bytes > 0 and size_bytes <= 20971520),
  created_at timestamptz not null default now()
);

create or replace function public.is_chat_member(gid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.chat_members where group_id = gid and user_id = auth.uid())
$$;

create or replace function public.is_activity_member(aid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.participations where activity_id = aid and user_id = auth.uid())
$$;

create or replace function public.is_activity_organizer(aid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.activities where id = aid and organizer_id = auth.uid())
$$;

-- ───────────────────────── notifications, reports, blocks ─────────────────────────
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  type public.notification_type not null,
  actor_id uuid references public.profiles (id) on delete set null,
  activity_id uuid references public.activities (id) on delete cascade,
  data jsonb not null default '{}',
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  target_type public.report_target not null,
  target_id text not null check (char_length(target_id) <= 64),
  reason text not null check (reason in ('spam','harassment','inappropriate','unsafe','impersonation','other')),
  details text check (details is null or char_length(details) <= 1000),
  status public.report_status not null default 'open',
  resolved_by uuid references public.profiles (id),
  resolved_at timestamptz,
  resolution_note text check (resolution_note is null or char_length(resolution_note) <= 500),
  created_at timestamptz not null default now()
);

create table public.blocks (
  blocker_id uuid not null references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

-- Who looked at a student ID, and why. Moderator access is audited.
create table public.moderation_audit (
  id bigint generated always as identity primary key,
  moderator_id uuid not null references public.profiles (id),
  action text not null,
  target_id text,
  note text,
  created_at timestamptz not null default now()
);

create or replace function public.is_blocked_between(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.blocks
    where (blocker_id = a and blocked_id = b) or (blocker_id = b and blocked_id = a))
$$;
