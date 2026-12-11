-- Independent review corrections (Phase 03).
-- P0-1 club impersonation · P0-2 preference privacy · P0-4 institutional identity · P0-5 helper grants
-- P0-6 hidden/cancelled activities in buddy discovery · P0-7 date validation on update

-- ───────── P0-4: teacher/staff identity must be verified by a moderator ─────────
alter table public.profiles add column identity_verified boolean not null default false;

create or replace function public.guard_profile() returns trigger
language plpgsql as $$
begin
  if public.is_api_caller() then
    new.id := old.id;
    new.is_demo := old.is_demo;
    new.created_at := old.created_at;
    new.identity_verified := old.identity_verified;
    -- Claiming a different member type always drops verification until a moderator re-checks it.
    if new.member_type is distinct from old.member_type then
      new.identity_verified := false;
    end if;
  end if;
  return new;
end $$;

create or replace function public.mod_set_identity_verified(p_user uuid, p_verified boolean)
returns void language plpgsql security definer set search_path = public as $$
declare v_mod uuid := public._require_moderator();
begin
  update public.profiles set identity_verified = p_verified where id = p_user;
  insert into public.moderation_audit (moderator_id, action, target_id)
  values (v_mod, case when p_verified then 'verify_identity' else 'unverify_identity' end, p_user::text);
end $$;

-- ───────── P0-1: only a verified organizer of that club, or a moderator, may set club_id ─────────
create or replace function public.can_use_club(p_club uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select p_club is null
      or public.is_moderator()
      or exists (select 1 from public.organizers o where o.user_id = auth.uid() and o.verified and o.club_id = p_club)
$$;

-- Organizers cannot pick their own club or verification; moderators assign both.
create or replace function public.guard_organizer() returns trigger
language plpgsql as $$
begin
  if public.is_api_caller() then
    if tg_op = 'INSERT' then
      new.verified := false; new.verified_by := null; new.verified_at := null; new.club_id := null;
    else
      new.verified := old.verified; new.verified_by := old.verified_by; new.verified_at := old.verified_at;
      new.user_id := old.user_id; new.club_id := old.club_id;
    end if;
  end if;
  return new;
end $$;

drop function if exists public.mod_set_organizer_verified(uuid, boolean, text);
create or replace function public.mod_set_organizer_verified(p_user uuid, p_verified boolean, p_title text default null, p_club uuid default null)
returns void language plpgsql security definer set search_path = public as $$
declare v_mod uuid := public._require_moderator();
begin
  insert into public.organizers (user_id, title) values (p_user, p_title) on conflict (user_id) do nothing;
  update public.organizers
     set verified = p_verified, title = coalesce(nullif(btrim(p_title), ''), title),
         club_id = case when p_verified then coalesce(p_club, club_id) else club_id end,
         verified_by = case when p_verified then v_mod end, verified_at = case when p_verified then now() end
   where user_id = p_user;
  insert into public.moderation_audit (moderator_id, action, target_id, note)
  values (v_mod, case when p_verified then 'verify_organizer' else 'unverify_organizer' end, p_user::text,
          concat_ws(' · ', p_title, (select name from public.clubs where id = p_club)));
  if p_verified then
    perform public._notify(p_user, 'organizer_verified', v_mod, null);
  end if;
end $$;

-- ───────── P0-1 + P0-7: activity guard ─────────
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
    new.id := old.id;
    new.organizer_id := old.organizer_id;
    new.approved_count := old.approved_count;
    new.is_hidden := old.is_hidden;
    new.hidden_reason := old.hidden_reason;
    new.is_demo := old.is_demo;
    new.created_at := old.created_at;
    new.status := old.status;
    new.university_approval := old.university_approval;
    if new.requires_university_approval and not old.requires_university_approval then
      new.university_approval := 'pending';
    elsif not new.requires_university_approval then
      new.university_approval := 'not_required';
    end if;
    if new.capacity < old.approved_count then
      raise exception 'Capacity cannot be lower than approved participants (%)', old.approved_count using errcode = '22023';
    end if;
    if old.status <> 'published' or old.ends_at < now() then
      raise exception 'Finished or cancelled activities cannot be edited' using errcode = 'P0001';
    end if;
  end if;

  -- Dates: same rules on create and on any change of time.
  if tg_op = 'INSERT' or new.starts_at is distinct from old.starts_at or new.ends_at is distinct from old.ends_at then
    if new.starts_at < now() then
      raise exception 'Start time must be in the future' using errcode = '22023';
    end if;
    if new.starts_at > now() + interval '180 days' then
      raise exception 'Activities can be scheduled up to 180 days ahead' using errcode = '22023';
    end if;
  end if;

  -- Official clubs: only that club's verified organizer (or a moderator) may attach an activity to it.
  if (tg_op = 'INSERT' or new.club_id is distinct from old.club_id) and not public.can_use_club(new.club_id) then
    raise exception 'Only a verified organizer of this club can post as the club' using errcode = '42501';
  end if;
  return new;
end $$;

-- ───────── P0-2: preference privacy ─────────
-- Caps stop a user selecting "everything" to read off someone else's full preferences.
alter table public.comfort_prefs
  add constraint categories_max_five check (cardinality(categories) <= 5),
  add constraint languages_max_four check (cardinality(languages) <= 4),
  add column pref_changes smallint not null default 0,
  add column pref_window date not null default current_date;

-- Rate-limit preference changes so overlaps cannot be probed by editing repeatedly.
create or replace function public.guard_prefs() returns trigger
language plpgsql as $$
begin
  if public.is_api_caller()
     and (new.categories, new.languages, new.availability) is distinct from (old.categories, old.languages, old.availability) then
    if old.pref_window <> current_date then
      new.pref_window := current_date; new.pref_changes := 1;
    else
      if old.pref_changes >= 10 then
        raise exception 'You have changed your preferences many times today. Try again tomorrow.' using errcode = 'P0001';
      end if;
      new.pref_changes := old.pref_changes + 1;
    end if;
  elsif public.is_api_caller() then
    new.pref_changes := old.pref_changes; new.pref_window := old.pref_window;
  end if;
  return new;
end $$;
create trigger prefs_guard before update on public.comfort_prefs for each row execute function public.guard_prefs();

drop function if exists public.suggest_buddies(integer);
drop function if exists public.activity_buddies(uuid);
drop function if exists public.people_cards(uuid[]);
drop function if exists public._people_cards(uuid[]);

-- Minimal card: at most two shared interests, one shared language, one shared time slot.
-- The full overlap is used only for ranking on the server and is never returned (score is null).
create function public._people_cards(p_ids uuid[])
returns table (
  id uuid, display_name text, member_type public.member_type, identity_verified boolean, faculty text, major text,
  academic_year smallint, avatar_path text, bio text, is_demo boolean, mbti text, zodiac text,
  shared_categories public.activity_category[], shared_languages text[], shared_availability text[],
  same_group_size boolean, same_faculty boolean, shared_activities integer, score integer, rank_key integer
)
language sql stable security definer set search_path = public as $$
  with me as (
    select p.faculty, c.categories, c.languages, c.availability, c.group_size
      from public.profiles p join public.comfort_prefs c on c.user_id = p.id where p.id = auth.uid()
  ), cand as (
    select p.*, c.categories, c.languages, c.availability, c.group_size, c.mbti as c_mbti, c.zodiac as c_zodiac,
           c.share_mbti, c.share_zodiac
      from public.profiles p join public.comfort_prefs c on c.user_id = p.id
     where p.id = any (p_ids) and p.id <> auth.uid()
  ), calc as (
    select cand.*,
      array(select unnest(cand.categories) intersect select unnest(me.categories)) as s_cat,
      array(select unnest(cand.languages) intersect select unnest(me.languages)) as s_lang,
      array(select unnest(cand.availability) intersect select unnest(me.availability)) as s_avail,
      (cand.group_size = me.group_size or cand.group_size = 'any' or me.group_size = 'any') as s_size,
      (cand.faculty is not null and cand.faculty = me.faculty) as s_fac,
      (select count(*)::int from public.participations a
         join public.participations b on a.activity_id = b.activity_id
         join public.activities act on act.id = a.activity_id
        where a.user_id = auth.uid() and b.user_id = cand.id and not act.is_hidden and act.status <> 'cancelled') as s_acts
    from cand cross join me
  )
  select calc.id, calc.display_name, calc.member_type, calc.identity_verified, calc.faculty, calc.major, calc.academic_year,
         calc.avatar_path, calc.bio, calc.is_demo,
         case when calc.share_mbti then calc.c_mbti end,
         case when calc.share_zodiac then calc.c_zodiac end,
         calc.s_cat[1:2], calc.s_lang[1:1], calc.s_avail[1:1], calc.s_size, calc.s_fac, calc.s_acts,
         null::int,
         (cardinality(calc.s_cat) * 3 + cardinality(calc.s_lang) * 2 + cardinality(calc.s_avail)
          + case when calc.s_size then 1 else 0 end + case when calc.s_fac then 1 else 0 end + calc.s_acts * 2)::int
    from calc
$$;

-- Is p_user someone the caller is going to the same visible, upcoming activity with, who opted in to "go together"?
create or replace function public._shares_buddy_activity(p_user uuid, p_activity uuid default null) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1
      from public.activity_join_requests them
      join public.activities a on a.id = them.activity_id
     where them.user_id = p_user and them.looking_for_buddy and them.status in ('pending', 'approved')
       and (p_activity is null or them.activity_id = p_activity)
       and a.status = 'published' and not a.is_hidden and a.ends_at > now()
       and (a.organizer_id = auth.uid() or exists (
             select 1 from public.activity_join_requests me
              where me.activity_id = them.activity_id and me.user_id = auth.uid() and me.status in ('pending', 'approved'))))
$$;

create function public.suggest_buddies(p_limit integer default 12)
returns table (
  id uuid, display_name text, member_type public.member_type, identity_verified boolean, faculty text, major text,
  academic_year smallint, avatar_path text, bio text, is_demo boolean, mbti text, zodiac text,
  shared_categories public.activity_category[], shared_languages text[], shared_availability text[],
  same_group_size boolean, same_faculty boolean, shared_activities integer, score integer
)
language sql stable security definer set search_path = public as $$
  select cards.id, cards.display_name, cards.member_type, cards.identity_verified, cards.faculty, cards.major, cards.academic_year,
         cards.avatar_path, cards.bio, cards.is_demo, cards.mbti, cards.zodiac, cards.shared_categories, cards.shared_languages,
         cards.shared_availability, cards.same_group_size, cards.same_faculty, cards.shared_activities, cards.score
    from public._people_cards(array(
      select p.id from public.profiles p join public.comfort_prefs c on c.user_id = p.id
       where p.id <> auth.uid() and p.onboarded and c.discoverable
         and not public.is_blocked_between(auth.uid(), p.id)
         and not exists (select 1 from public.buddy_matches m
                          where m.user_a = least(auth.uid(), p.id) and m.user_b = greatest(auth.uid(), p.id))
         and not exists (select 1 from public.buddy_requests r where r.status = 'pending'
                          and ((r.from_user = auth.uid() and r.to_user = p.id) or (r.from_user = p.id and r.to_user = auth.uid())))
    )) cards
   where cards.rank_key > 0
   order by cards.rank_key desc, cards.display_name
   limit least(greatest(p_limit, 1), 50)
$$;

-- "Go together": only for people in the same visible, upcoming activity as the caller, who explicitly opted in.
create function public.activity_buddies(p_activity uuid)
returns table (
  id uuid, display_name text, member_type public.member_type, identity_verified boolean, faculty text, major text,
  academic_year smallint, avatar_path text, bio text, is_demo boolean, mbti text, zodiac text,
  shared_categories public.activity_category[], shared_languages text[], shared_availability text[],
  same_group_size boolean, same_faculty boolean, shared_activities integer, score integer, is_going boolean
)
language sql stable security definer set search_path = public as $$
  with pool as (
    select r.user_id, (r.status = 'approved') as going
      from public.activity_join_requests r
     where r.activity_id = p_activity and r.user_id <> auth.uid()
       and public._shares_buddy_activity(r.user_id, p_activity)
       and not public.is_blocked_between(auth.uid(), r.user_id)
  )
  select cards.id, cards.display_name, cards.member_type, cards.identity_verified, cards.faculty, cards.major, cards.academic_year,
         cards.avatar_path, cards.bio, cards.is_demo, cards.mbti, cards.zodiac, cards.shared_categories, cards.shared_languages,
         cards.shared_availability, cards.same_group_size, cards.same_faculty, cards.shared_activities, cards.score, pool.going
    from public._people_cards(array(select user_id from pool)) cards join pool on pool.user_id = cards.id
   order by cards.rank_key desc
   limit 24
$$;

create function public.people_cards(p_ids uuid[])
returns table (
  id uuid, display_name text, member_type public.member_type, identity_verified boolean, faculty text, major text,
  academic_year smallint, avatar_path text, bio text, is_demo boolean, mbti text, zodiac text,
  shared_categories public.activity_category[], shared_languages text[], shared_availability text[],
  same_group_size boolean, same_faculty boolean, shared_activities integer, score integer
)
language sql stable security definer set search_path = public as $$
  select cards.id, cards.display_name, cards.member_type, cards.identity_verified, cards.faculty, cards.major, cards.academic_year,
         cards.avatar_path, cards.bio, cards.is_demo, cards.mbti, cards.zodiac, cards.shared_categories, cards.shared_languages,
         cards.shared_availability, cards.same_group_size, cards.same_faculty, cards.shared_activities, cards.score
    from public._people_cards(array(
      select u from unnest(p_ids[1:100]) as u
       where not public.is_blocked_between(auth.uid(), u)
         and (
           exists (select 1 from public.comfort_prefs c where c.user_id = u and c.discoverable)
           or exists (select 1 from public.buddy_matches m where m.user_a = least(auth.uid(), u) and m.user_b = greatest(auth.uid(), u))
           or exists (select 1 from public.buddy_requests r where r.status = 'pending'
                       and ((r.from_user = auth.uid() and r.to_user = u) or (r.from_user = u and r.to_user = auth.uid())))
           or public._shares_buddy_activity(u)
         )
    )) cards
$$;

-- ───────── P0-6: buddy requests respect activity visibility and consent ─────────
create or replace function public.send_buddy_request(p_to uuid, p_activity uuid default null, p_message text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_me uuid := public._require_user();
  v_reverse public.buddy_requests;
  v_recent int;
  v_discoverable boolean;
begin
  if p_to = v_me then
    raise exception 'You cannot connect with yourself' using errcode = 'P0001';
  end if;
  select c.discoverable into v_discoverable from public.comfort_prefs c where c.user_id = p_to;
  if not found then
    raise exception 'Person not found' using errcode = 'P0002';
  end if;
  if public.is_blocked_between(v_me, p_to) then
    raise exception 'You cannot connect with this person' using errcode = '42501';
  end if;
  if p_activity is not null and not public._shares_buddy_activity(p_to, p_activity) then
    raise exception 'This person is not looking for a buddy for this activity' using errcode = '42501';
  end if;
  if p_activity is null and not v_discoverable then
    raise exception 'This person is not accepting connection requests' using errcode = '42501';
  end if;
  if exists (select 1 from public.buddy_matches where user_a = least(v_me, p_to) and user_b = greatest(v_me, p_to)) then
    raise exception 'You are already connected' using errcode = '23505';
  end if;

  select * into v_reverse from public.buddy_requests
   where from_user = p_to and to_user = v_me and status = 'pending' for update;
  if found then
    update public.buddy_requests set status = 'accepted', responded_at = now() where id = v_reverse.id;
    insert into public.buddy_matches (user_a, user_b, activity_id)
      values (least(v_me, p_to), greatest(v_me, p_to), coalesce(p_activity, v_reverse.activity_id)) on conflict do nothing;
    perform public._notify(p_to, 'buddy_match', v_me, coalesce(p_activity, v_reverse.activity_id));
    perform public._notify(v_me, 'buddy_match', p_to, coalesce(p_activity, v_reverse.activity_id));
    return jsonb_build_object('status', 'matched', 'request_id', v_reverse.id);
  end if;

  if exists (select 1 from public.buddy_requests where from_user = v_me and to_user = p_to and status = 'pending') then
    raise exception 'Your request is already waiting for a reply' using errcode = '23505';
  end if;
  select count(*) into v_recent from public.buddy_requests where from_user = v_me and created_at > now() - interval '24 hours';
  if v_recent >= 20 then
    raise exception 'Limit reached: 20 connection requests per 24 hours' using errcode = 'P0001';
  end if;

  insert into public.buddy_requests (from_user, to_user, activity_id, message)
  values (v_me, p_to, p_activity, nullif(btrim(p_message), ''));
  perform public._notify(p_to, 'buddy_request_received', v_me, p_activity);
  return jsonb_build_object('status', 'pending');
end $$;

-- Buddy counts on Explore only consider visible, upcoming activities (unchanged rule, restated for clarity).
create or replace function public.my_buddies_going()
returns table (activity_id uuid, buddy_count integer)
language sql stable security definer set search_path = public as $$
  select p.activity_id, count(*)::int
    from public.buddy_matches m
    join public.participations p on p.user_id = case when m.user_a = auth.uid() then m.user_b else m.user_a end
    join public.activities a on a.id = p.activity_id
   where (m.user_a = auth.uid() or m.user_b = auth.uid())
     and a.status = 'published' and not a.is_hidden and a.ends_at > now()
   group by p.activity_id
$$;

-- ───────── P0-4: new accounts never start with a verified identity ─────────
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_name text := coalesce(nullif(btrim(new.raw_user_meta_data ->> 'display_name'), ''), split_part(new.email, '@', 1));
  v_type public.member_type := case when new.raw_user_meta_data ->> 'member_type' in ('student', 'teacher', 'staff')
                                    then (new.raw_user_meta_data ->> 'member_type')::public.member_type else 'student' end;
begin
  insert into public.profiles (id, display_name, member_type, is_demo, identity_verified)
  values (new.id, left(v_name, 60), v_type, false, false);
  insert into public.comfort_prefs (user_id) values (new.id);
  insert into public.private_identity (user_id) values (new.id);
  return new;
end $$;

-- ───────── P0-5: explicit function allowlist ─────────
-- Default: nothing is executable by API roles. Then grant only (a) RPCs the app calls and
-- (b) the auth.uid()-scoped predicates that RLS policies evaluate as the caller.
revoke execute on all functions in schema public from public, anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;

grant execute on function
  public.is_moderator(), public.is_chat_member(uuid), public.is_activity_member(uuid),
  public.is_activity_organizer(uuid), public.try_uuid(text), public.is_api_caller(), public.can_use_club(uuid)
to authenticated;

grant execute on function
  public.request_to_join(uuid, text, boolean), public.respond_join_request(uuid, boolean),
  public.leave_activity(uuid), public.remove_participant(uuid, uuid), public.cancel_activity(uuid, text),
  public.suggest_buddies(integer), public.activity_buddies(uuid), public.people_cards(uuid[]),
  public.send_buddy_request(uuid, uuid, text), public.respond_buddy_request(uuid, boolean),
  public.cancel_buddy_request(uuid), public.remove_buddy(uuid), public.my_buddies_going(),
  public.my_chats(), public.mark_chat_read(uuid), public.send_attachment(uuid, text, text, text, integer, text),
  public.mark_notifications_read(uuid[]), public.request_organizer_verification(text),
  public.mod_set_activity_hidden(uuid, boolean, text), public.mod_set_university_approval(uuid, public.university_approval),
  public.mod_set_organizer_verified(uuid, boolean, text, uuid), public.mod_set_identity_verified(uuid, boolean),
  public.mod_resolve_report(uuid, public.report_status, text), public.mod_hide_message(bigint, boolean),
  public.mod_reveal_student_id(uuid, text), public.mod_get_message(bigint)
to authenticated;
