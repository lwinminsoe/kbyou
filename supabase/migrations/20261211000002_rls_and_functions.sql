-- KBYOU row-level security, sensitive operations, storage and realtime.

-- ───────────────────────── RLS ─────────────────────────
alter table public.profiles enable row level security;
alter table public.private_identity enable row level security;
alter table public.user_roles enable row level security;
alter table public.comfort_prefs enable row level security;
alter table public.clubs enable row level security;
alter table public.organizers enable row level security;
alter table public.activities enable row level security;
alter table public.activity_join_requests enable row level security;
alter table public.participations enable row level security;
alter table public.buddy_requests enable row level security;
alter table public.buddy_matches enable row level security;
alter table public.chat_groups enable row level security;
alter table public.chat_members enable row level security;
alter table public.messages enable row level security;
alter table public.message_attachments enable row level security;
alter table public.notifications enable row level security;
alter table public.reports enable row level security;
alter table public.blocks enable row level security;
alter table public.moderation_audit enable row level security;

-- Anonymous visitors get nothing from the API.
revoke all on all tables in schema public from anon;

create policy profiles_read on public.profiles for select to authenticated using (true);
create policy profiles_update_own on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- Student ID: owner only. Moderators use mod_reveal_student_id(), which is audited.
create policy identity_read_own on public.private_identity for select to authenticated using (user_id = auth.uid());
create policy identity_update_own on public.private_identity for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy roles_read_own on public.user_roles for select to authenticated
  using (user_id = auth.uid() or public.is_moderator());
-- No insert/update/delete policy: roles are granted only by database administrators.

create policy prefs_read_own on public.comfort_prefs for select to authenticated using (user_id = auth.uid());
create policy prefs_update_own on public.comfort_prefs for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy clubs_read on public.clubs for select to authenticated using (true);

create policy organizers_read on public.organizers for select to authenticated using (true);
create policy organizers_insert_own on public.organizers for insert to authenticated with check (user_id = auth.uid());
create policy organizers_update_own on public.organizers for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy activities_read on public.activities for select to authenticated
  using (not is_hidden or organizer_id = auth.uid() or public.is_moderator());
create policy activities_insert_own on public.activities for insert to authenticated
  with check (organizer_id = auth.uid());
create policy activities_update_own on public.activities for update to authenticated
  using (organizer_id = auth.uid()) with check (organizer_id = auth.uid());

create policy join_requests_read on public.activity_join_requests for select to authenticated
  using (user_id = auth.uid() or public.is_activity_organizer(activity_id) or public.is_moderator());

create policy participations_read on public.participations for select to authenticated
  using (user_id = auth.uid() or public.is_activity_member(activity_id) or public.is_moderator());

create policy buddy_requests_read on public.buddy_requests for select to authenticated
  using (from_user = auth.uid() or to_user = auth.uid());

create policy buddy_matches_read on public.buddy_matches for select to authenticated
  using (user_a = auth.uid() or user_b = auth.uid());

create policy chat_groups_read on public.chat_groups for select to authenticated using (public.is_chat_member(id));
create policy chat_members_read on public.chat_members for select to authenticated using (public.is_chat_member(group_id));

create policy messages_read on public.messages for select to authenticated
  using (public.is_chat_member(group_id) and (not is_hidden or public.is_moderator()));
create policy messages_insert on public.messages for insert to authenticated
  with check (sender_id = auth.uid() and not has_attachment and not is_hidden and public.is_chat_member(group_id));

create policy attachments_read on public.message_attachments for select to authenticated
  using (public.is_chat_member(group_id));

create policy notifications_read_own on public.notifications for select to authenticated using (user_id = auth.uid());

create policy reports_read on public.reports for select to authenticated
  using (reporter_id = auth.uid() or public.is_moderator());
create policy reports_insert_own on public.reports for insert to authenticated with check (reporter_id = auth.uid());

create policy blocks_read_own on public.blocks for select to authenticated using (blocker_id = auth.uid());
create policy blocks_insert_own on public.blocks for insert to authenticated with check (blocker_id = auth.uid());
create policy blocks_delete_own on public.blocks for delete to authenticated using (blocker_id = auth.uid());

create policy audit_read_mod on public.moderation_audit for select to authenticated using (public.is_moderator());

-- ───────────────────────── internal helpers ─────────────────────────
create or replace function public._notify(
  p_user uuid, p_type public.notification_type, p_actor uuid, p_activity uuid, p_data jsonb default '{}'
) returns void language sql security definer set search_path = public as $$
  insert into public.notifications (user_id, type, actor_id, activity_id, data)
  values (p_user, p_type, p_actor, p_activity, coalesce(p_data, '{}'::jsonb));
$$;

create or replace function public._require_user() returns uuid
language plpgsql stable as $$
begin
  if auth.uid() is null then
    raise exception 'Sign in required' using errcode = '42501';
  end if;
  return auth.uid();
end $$;

-- After an activity is created: organizer seat, chat group, organizer profile row.
create or replace function public.after_activity_insert() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_group uuid;
begin
  insert into public.organizers (user_id) values (new.organizer_id) on conflict do nothing;
  insert into public.participations (activity_id, user_id, role) values (new.id, new.organizer_id, 'organizer');
  insert into public.chat_groups (activity_id) values (new.id) returning id into v_group;
  insert into public.chat_members (group_id, user_id, role) values (v_group, new.organizer_id, 'organizer');
  return new;
end $$;
create trigger activities_after_insert after insert on public.activities
  for each row execute function public.after_activity_insert();

-- Tell participants when time or place changes.
create or replace function public.after_activity_update() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'published' and (new.starts_at, new.ends_at, new.location) is distinct from (old.starts_at, old.ends_at, old.location) then
    insert into public.notifications (user_id, type, actor_id, activity_id, data)
    select p.user_id, 'activity_updated', new.organizer_id, new.id,
           jsonb_build_object('title', new.title, 'starts_at', new.starts_at, 'location', new.location)
    from public.participations p where p.activity_id = new.id and p.user_id <> new.organizer_id;
  end if;
  return new;
end $$;
create trigger activities_after_update after update on public.activities
  for each row execute function public.after_activity_update();

-- Message rate limit: 30 per minute per sender.
create or replace function public.guard_message() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_n int; v_status public.activity_status;
begin
  select count(*) into v_n from public.messages
   where sender_id = new.sender_id and created_at > now() - interval '1 minute';
  if v_n >= 30 then
    raise exception 'You are sending messages too quickly. Wait a moment.' using errcode = 'P0001';
  end if;
  select a.status into v_status from public.chat_groups g join public.activities a on a.id = g.activity_id where g.id = new.group_id;
  if v_status = 'cancelled' then
    raise exception 'This activity was cancelled; its chat is read-only.' using errcode = 'P0001';
  end if;
  if auth.uid() is not null then
    new.created_at := now();  -- clients cannot backdate messages
  end if;
  return new;
end $$;
create trigger messages_guard before insert on public.messages for each row execute function public.guard_message();

-- Report rate limit and immutable fields.
create or replace function public.guard_report() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_n int;
begin
  select count(*) into v_n from public.reports where reporter_id = new.reporter_id and created_at > now() - interval '24 hours';
  if v_n >= 10 then
    raise exception 'Report limit reached for today. A moderator will review your earlier reports.' using errcode = 'P0001';
  end if;
  new.status := 'open'; new.resolved_by := null; new.resolved_at := null; new.resolution_note := null;
  return new;
end $$;
create trigger reports_guard before insert on public.reports for each row execute function public.guard_report();

-- Blocking ends any pending buddy request and connection between the two people.
create or replace function public.after_block() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.buddy_requests set status = 'cancelled', responded_at = now()
   where status = 'pending'
     and ((from_user = new.blocker_id and to_user = new.blocked_id) or (from_user = new.blocked_id and to_user = new.blocker_id));
  delete from public.buddy_matches
   where user_a = least(new.blocker_id, new.blocked_id) and user_b = greatest(new.blocker_id, new.blocked_id);
  return new;
end $$;
create trigger blocks_after_insert after insert on public.blocks for each row execute function public.after_block();

-- ───────────────────────── joining & approval ─────────────────────────
create or replace function public.request_to_join(p_activity uuid, p_message text default null, p_looking_for_buddy boolean default false)
returns public.activity_join_requests
language plpgsql security definer set search_path = public as $$
declare
  v_me uuid := public._require_user();
  v_act public.activities;
  v_existing public.activity_join_requests;
  v_recent int;
  v_row public.activity_join_requests;
begin
  select * into v_act from public.activities where id = p_activity;
  if not found or v_act.is_hidden then
    raise exception 'Activity not found' using errcode = 'P0002';
  end if;
  if v_act.organizer_id = v_me then
    raise exception 'You are organizing this activity' using errcode = 'P0001';
  end if;
  if v_act.status <> 'published' or v_act.starts_at <= now() then
    raise exception 'This activity is no longer accepting requests' using errcode = 'P0001';
  end if;
  if public.is_blocked_between(v_me, v_act.organizer_id) then
    raise exception 'You cannot join this activity' using errcode = '42501';
  end if;
  if v_act.approved_count >= v_act.capacity then
    raise exception 'This activity is full' using errcode = 'P0001';
  end if;
  select count(*) into v_recent from public.activity_join_requests
   where user_id = v_me and created_at > now() - interval '24 hours';
  if v_recent >= 20 then
    raise exception 'Limit reached: 20 join requests per 24 hours' using errcode = 'P0001';
  end if;

  select * into v_existing from public.activity_join_requests where activity_id = p_activity and user_id = v_me;
  if found then
    if v_existing.status in ('pending', 'approved') then
      raise exception 'You already have a % request for this activity', v_existing.status using errcode = '23505';
    elsif v_existing.status in ('rejected', 'removed') then
      raise exception 'The organizer has not accepted a request from you for this activity' using errcode = 'P0001';
    end if;
    update public.activity_join_requests
       set status = 'pending', message = p_message, looking_for_buddy = p_looking_for_buddy,
           decided_by = null, decided_at = null, created_at = now()
     where id = v_existing.id returning * into v_row;
  else
    insert into public.activity_join_requests (activity_id, user_id, message, looking_for_buddy)
    values (p_activity, v_me, nullif(btrim(p_message), ''), p_looking_for_buddy) returning * into v_row;
  end if;

  perform public._notify(v_act.organizer_id, 'join_request_received', v_me, p_activity, jsonb_build_object('title', v_act.title));
  perform public._notify(v_me, 'join_request_submitted', v_act.organizer_id, p_activity, jsonb_build_object('title', v_act.title));
  return v_row;
end $$;

-- Capacity is enforced atomically: the activity row is locked for the whole decision,
-- so concurrent approvals serialize and can never exceed capacity.
create or replace function public.respond_join_request(p_request uuid, p_approve boolean)
returns public.activity_join_requests
language plpgsql security definer set search_path = public as $$
declare
  v_me uuid := public._require_user();
  v_activity_id uuid;
  v_act public.activities;
  v_req public.activity_join_requests;
  v_group uuid;
begin
  select activity_id into v_activity_id from public.activity_join_requests where id = p_request;
  if not found then
    raise exception 'Request not found' using errcode = 'P0002';
  end if;
  select * into v_act from public.activities where id = v_activity_id for update;
  if v_act.organizer_id <> v_me then
    raise exception 'Only the organizer can respond to requests' using errcode = '42501';
  end if;
  select * into v_req from public.activity_join_requests where id = p_request for update;
  if v_req.status <> 'pending' then
    raise exception 'This request was already %', v_req.status using errcode = 'P0001';
  end if;

  if p_approve then
    if v_act.status <> 'published' then
      raise exception 'This activity is not active' using errcode = 'P0001';
    end if;
    if v_act.approved_count >= v_act.capacity then
      raise exception 'No places left. Increase capacity or decline the request.' using errcode = 'P0001';
    end if;
    insert into public.participations (activity_id, user_id, role) values (v_act.id, v_req.user_id, 'participant');
    update public.activities set approved_count = approved_count + 1 where id = v_act.id;
    select id into v_group from public.chat_groups where activity_id = v_act.id;
    insert into public.chat_members (group_id, user_id, role) values (v_group, v_req.user_id, 'member')
      on conflict do nothing;
    update public.activity_join_requests set status = 'approved', decided_by = v_me, decided_at = now()
      where id = p_request returning * into v_req;
    perform public._notify(v_req.user_id, 'join_request_approved', v_me, v_act.id, jsonb_build_object('title', v_act.title));
  else
    update public.activity_join_requests set status = 'rejected', decided_by = v_me, decided_at = now()
      where id = p_request returning * into v_req;
    perform public._notify(v_req.user_id, 'join_request_rejected', v_me, v_act.id, jsonb_build_object('title', v_act.title));
  end if;
  return v_req;
end $$;

-- Shared removal path: participation, chat access and counter change together.
create or replace function public._remove_member(p_activity uuid, p_user uuid, p_new_status public.join_status)
returns void language plpgsql security definer set search_path = public as $$
declare v_deleted int;
begin
  perform 1 from public.activities where id = p_activity for update;
  delete from public.participations where activity_id = p_activity and user_id = p_user and role = 'participant';
  get diagnostics v_deleted = row_count;
  if v_deleted > 0 then
    update public.activities set approved_count = greatest(approved_count - 1, 0) where id = p_activity;
  end if;
  delete from public.chat_members cm using public.chat_groups g
   where cm.group_id = g.id and g.activity_id = p_activity and cm.user_id = p_user and cm.role = 'member';
  update public.activity_join_requests set status = p_new_status, decided_at = now()
   where activity_id = p_activity and user_id = p_user and status in ('pending', 'approved');
end $$;

create or replace function public.leave_activity(p_activity uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v_me uuid := public._require_user();
begin
  if not exists (select 1 from public.activity_join_requests
                  where activity_id = p_activity and user_id = v_me and status in ('pending','approved')) then
    raise exception 'You have no active request for this activity' using errcode = 'P0002';
  end if;
  perform public._remove_member(p_activity, v_me, 'withdrawn');
end $$;

create or replace function public.remove_participant(p_activity uuid, p_user uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v_me uuid := public._require_user(); v_title text;
begin
  select title into v_title from public.activities where id = p_activity and organizer_id = v_me;
  if not found then
    raise exception 'Only the organizer can remove participants' using errcode = '42501';
  end if;
  if p_user = v_me then
    raise exception 'Organizers cannot remove themselves' using errcode = 'P0001';
  end if;
  perform public._remove_member(p_activity, p_user, 'removed');
  perform public._notify(p_user, 'participant_removed', v_me, p_activity, jsonb_build_object('title', v_title));
end $$;

create or replace function public.cancel_activity(p_activity uuid, p_reason text default null) returns void
language plpgsql security definer set search_path = public as $$
declare v_me uuid := public._require_user(); v_act public.activities;
begin
  select * into v_act from public.activities where id = p_activity for update;
  if not found or (v_act.organizer_id <> v_me and not public.is_moderator()) then
    raise exception 'Only the organizer can cancel this activity' using errcode = '42501';
  end if;
  if v_act.status = 'cancelled' then
    return;
  end if;
  update public.activities set status = 'cancelled' where id = p_activity;
  insert into public.notifications (user_id, type, actor_id, activity_id, data)
  select distinct r.user_id, 'activity_cancelled'::public.notification_type, v_me, p_activity,
         jsonb_build_object('title', v_act.title, 'reason', left(p_reason, 280))
    from public.activity_join_requests r
   where r.activity_id = p_activity and r.status in ('pending', 'approved');
  update public.activity_join_requests set status = 'rejected', decided_at = now()
   where activity_id = p_activity and status = 'pending';
end $$;

-- ───────────────────────── buddies ─────────────────────────
-- Cards reveal only overlaps with the caller's own preferences (the explainable reasons),
-- plus MBTI/zodiac when their owner chose to share them. Never student IDs.
create or replace function public._people_cards(p_ids uuid[])
returns table (
  id uuid, display_name text, member_type public.member_type, faculty text, major text,
  academic_year smallint, avatar_path text, bio text, is_demo boolean,
  mbti text, zodiac text,
  shared_categories public.activity_category[], shared_languages text[], shared_availability text[],
  same_group_size boolean, same_faculty boolean, shared_activities integer, score integer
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
      (select count(*)::int from public.participations a join public.participations b on a.activity_id = b.activity_id
        where a.user_id = auth.uid() and b.user_id = cand.id) as s_acts
    from cand cross join me
  )
  select calc.id, calc.display_name, calc.member_type, calc.faculty, calc.major, calc.academic_year,
         calc.avatar_path, calc.bio, calc.is_demo,
         case when calc.share_mbti then calc.c_mbti end,
         case when calc.share_zodiac then calc.c_zodiac end,
         calc.s_cat, calc.s_lang, calc.s_avail, calc.s_size, calc.s_fac, calc.s_acts,
         (cardinality(calc.s_cat) * 3 + cardinality(calc.s_lang) * 2 + cardinality(calc.s_avail)
          + case when calc.s_size then 1 else 0 end + case when calc.s_fac then 1 else 0 end
          + calc.s_acts * 2)::int
    from calc
$$;

create or replace function public.suggest_buddies(p_limit integer default 12)
returns table (
  id uuid, display_name text, member_type public.member_type, faculty text, major text,
  academic_year smallint, avatar_path text, bio text, is_demo boolean, mbti text, zodiac text,
  shared_categories public.activity_category[], shared_languages text[], shared_availability text[],
  same_group_size boolean, same_faculty boolean, shared_activities integer, score integer
)
language sql stable security definer set search_path = public as $$
  select * from public._people_cards(array(
    select p.id from public.profiles p join public.comfort_prefs c on c.user_id = p.id
     where p.id <> auth.uid() and p.onboarded and c.discoverable
       and not public.is_blocked_between(auth.uid(), p.id)
       and not exists (select 1 from public.buddy_matches m
                        where m.user_a = least(auth.uid(), p.id) and m.user_b = greatest(auth.uid(), p.id))
       and not exists (select 1 from public.buddy_requests r where r.status = 'pending'
                        and ((r.from_user = auth.uid() and r.to_user = p.id) or (r.from_user = p.id and r.to_user = auth.uid())))
  )) cards
  where cards.score > 0
  order by cards.score desc, cards.display_name
  limit least(greatest(p_limit, 1), 50)
$$;

-- People who opted in as "looking for a buddy" for this activity, plus discoverable participants.
create or replace function public.activity_buddies(p_activity uuid)
returns table (
  id uuid, display_name text, member_type public.member_type, faculty text, major text,
  academic_year smallint, avatar_path text, bio text, is_demo boolean, mbti text, zodiac text,
  shared_categories public.activity_category[], shared_languages text[], shared_availability text[],
  same_group_size boolean, same_faculty boolean, shared_activities integer, score integer,
  is_going boolean
)
language sql stable security definer set search_path = public as $$
  with pool as (
    select r.user_id, (r.status = 'approved') as going
      from public.activity_join_requests r join public.comfort_prefs c on c.user_id = r.user_id
     where r.activity_id = p_activity and r.status in ('pending', 'approved')
       and (r.looking_for_buddy or (r.status = 'approved' and c.discoverable))
       and not public.is_blocked_between(auth.uid(), r.user_id)
  )
  select cards.*, pool.going
    from public._people_cards(array(select user_id from pool)) cards join pool on pool.user_id = cards.id
   order by cards.score desc
   limit 24
$$;

create or replace function public.people_cards(p_ids uuid[])
returns table (
  id uuid, display_name text, member_type public.member_type, faculty text, major text,
  academic_year smallint, avatar_path text, bio text, is_demo boolean, mbti text, zodiac text,
  shared_categories public.activity_category[], shared_languages text[], shared_availability text[],
  same_group_size boolean, same_faculty boolean, shared_activities integer, score integer
)
language sql stable security definer set search_path = public as $$
  select * from public._people_cards(p_ids[1:100])
$$;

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
  if not v_discoverable and not exists (
       select 1 from public.activity_join_requests r
        where r.user_id = p_to and r.looking_for_buddy and r.status in ('pending','approved')
          and (p_activity is null or r.activity_id = p_activity)) then
    raise exception 'This person is not accepting connection requests' using errcode = '42501';
  end if;
  if exists (select 1 from public.buddy_matches where user_a = least(v_me, p_to) and user_b = greatest(v_me, p_to)) then
    raise exception 'You are already connected' using errcode = '23505';
  end if;

  -- Mutual interest: they already asked you, so this completes the connection.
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

create or replace function public.respond_buddy_request(p_request uuid, p_accept boolean)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_me uuid := public._require_user(); v_req public.buddy_requests;
begin
  select * into v_req from public.buddy_requests where id = p_request for update;
  if not found or v_req.to_user <> v_me then
    raise exception 'Request not found' using errcode = 'P0002';
  end if;
  if v_req.status <> 'pending' then
    raise exception 'This request was already %', v_req.status using errcode = 'P0001';
  end if;
  if p_accept then
    if public.is_blocked_between(v_me, v_req.from_user) then
      raise exception 'You cannot connect with this person' using errcode = '42501';
    end if;
    update public.buddy_requests set status = 'accepted', responded_at = now() where id = p_request;
    insert into public.buddy_matches (user_a, user_b, activity_id)
      values (least(v_me, v_req.from_user), greatest(v_me, v_req.from_user), v_req.activity_id) on conflict do nothing;
    perform public._notify(v_req.from_user, 'buddy_match', v_me, v_req.activity_id);
    return jsonb_build_object('status', 'matched');
  end if;
  update public.buddy_requests set status = 'declined', responded_at = now() where id = p_request;
  return jsonb_build_object('status', 'declined');
end $$;

create or replace function public.cancel_buddy_request(p_request uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.buddy_requests set status = 'cancelled', responded_at = now()
   where id = p_request and from_user = public._require_user() and status = 'pending';
  if not found then
    raise exception 'Request not found' using errcode = 'P0002';
  end if;
end $$;

create or replace function public.remove_buddy(p_other uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v_me uuid := public._require_user();
begin
  delete from public.buddy_matches where user_a = least(v_me, p_other) and user_b = greatest(v_me, p_other);
end $$;

-- Count of my connections approved for each upcoming activity (a comfort signal on Explore).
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

-- ───────────────────────── chat ─────────────────────────
create or replace function public.my_chats()
returns table (
  group_id uuid, activity_id uuid, title text, category public.activity_category, starts_at timestamptz,
  status public.activity_status, member_count integer, last_body text, last_at timestamptz,
  last_sender text, unread integer
)
language sql stable security definer set search_path = public as $$
  select g.id, a.id, a.title, a.category, a.starts_at, a.status,
         (select count(*)::int from public.chat_members x where x.group_id = g.id),
         lm.body, lm.created_at, lp.display_name,
         (select count(*)::int from public.messages m2
           where m2.group_id = g.id and not m2.is_hidden and m2.sender_id <> auth.uid()
             and m2.created_at > coalesce(cm.last_read_at, cm.joined_at))
    from public.chat_members cm
    join public.chat_groups g on g.id = cm.group_id
    join public.activities a on a.id = g.activity_id
    left join lateral (select m.body, m.created_at, m.sender_id, m.has_attachment from public.messages m
                        where m.group_id = g.id and not m.is_hidden order by m.created_at desc limit 1) lm on true
    left join public.profiles lp on lp.id = lm.sender_id
   where cm.user_id = auth.uid()
   order by coalesce(lm.created_at, g.created_at) desc
$$;

create or replace function public.mark_chat_read(p_group uuid) returns void
language sql security definer set search_path = public as $$
  update public.chat_members set last_read_at = now() where group_id = p_group and user_id = auth.uid();
$$;

create or replace function public.send_attachment(
  p_group uuid, p_path text, p_name text, p_mime text, p_size integer, p_body text default ''
) returns bigint language plpgsql security definer set search_path = public, storage as $$
declare v_me uuid := public._require_user(); v_msg bigint;
begin
  if not public.is_chat_member(p_group) then
    raise exception 'You are not a member of this chat' using errcode = '42501';
  end if;
  if split_part(p_path, '/', 1) <> p_group::text or split_part(p_path, '/', 2) <> v_me::text then
    raise exception 'Invalid attachment path' using errcode = '22023';
  end if;
  if not exists (select 1 from storage.objects where bucket_id = 'chat-attachments' and name = p_path) then
    raise exception 'Upload not found' using errcode = 'P0002';
  end if;
  insert into public.messages (group_id, sender_id, body, has_attachment)
  values (p_group, v_me, coalesce(left(p_body, 2000), ''), true) returning id into v_msg;
  insert into public.message_attachments (message_id, group_id, storage_path, file_name, mime_type, size_bytes)
  values (v_msg, p_group, p_path, left(p_name, 200), p_mime, p_size);
  return v_msg;
end $$;

-- ───────────────────────── notifications ─────────────────────────
create or replace function public.mark_notifications_read(p_ids uuid[] default null) returns void
language sql security definer set search_path = public as $$
  update public.notifications set read_at = now()
   where user_id = auth.uid() and read_at is null and (p_ids is null or id = any (p_ids));
$$;

-- ───────────────────────── organizer verification ─────────────────────────
create or replace function public.request_organizer_verification(p_title text) returns void
language plpgsql security definer set search_path = public as $$
declare v_me uuid := public._require_user();
begin
  if char_length(btrim(coalesce(p_title, ''))) < 2 then
    raise exception 'Tell moderators which club or office you organize for' using errcode = '22023';
  end if;
  insert into public.organizers (user_id, title, verification_requested_at)
  values (v_me, left(btrim(p_title), 80), now())
  on conflict (user_id) do update set title = excluded.title, verification_requested_at = now();
end $$;

-- ───────────────────────── moderation ─────────────────────────
create or replace function public._require_moderator() returns uuid
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_moderator() then
    raise exception 'Moderator access required' using errcode = '42501';
  end if;
  return auth.uid();
end $$;

create or replace function public.mod_set_activity_hidden(p_activity uuid, p_hidden boolean, p_reason text default null)
returns void language plpgsql security definer set search_path = public as $$
declare v_mod uuid := public._require_moderator();
begin
  update public.activities set is_hidden = p_hidden, hidden_reason = case when p_hidden then left(p_reason, 280) end
   where id = p_activity;
  insert into public.moderation_audit (moderator_id, action, target_id, note)
  values (v_mod, case when p_hidden then 'hide_activity' else 'unhide_activity' end, p_activity::text, left(p_reason, 280));
end $$;

create or replace function public.mod_set_university_approval(p_activity uuid, p_status public.university_approval)
returns void language plpgsql security definer set search_path = public as $$
declare v_mod uuid := public._require_moderator(); v_act public.activities;
begin
  update public.activities set university_approval = p_status,
         requires_university_approval = (p_status <> 'not_required')
   where id = p_activity returning * into v_act;
  insert into public.moderation_audit (moderator_id, action, target_id, note)
  values (v_mod, 'university_approval', p_activity::text, p_status::text);
  perform public._notify(v_act.organizer_id, 'university_approval_changed', v_mod, p_activity,
                         jsonb_build_object('title', v_act.title, 'status', p_status));
end $$;

create or replace function public.mod_set_organizer_verified(p_user uuid, p_verified boolean, p_title text default null)
returns void language plpgsql security definer set search_path = public as $$
declare v_mod uuid := public._require_moderator();
begin
  insert into public.organizers (user_id, title) values (p_user, p_title) on conflict (user_id) do nothing;
  update public.organizers
     set verified = p_verified, title = coalesce(nullif(btrim(p_title), ''), title),
         verified_by = case when p_verified then v_mod end, verified_at = case when p_verified then now() end
   where user_id = p_user;
  insert into public.moderation_audit (moderator_id, action, target_id, note)
  values (v_mod, case when p_verified then 'verify_organizer' else 'unverify_organizer' end, p_user::text, p_title);
  if p_verified then
    perform public._notify(p_user, 'organizer_verified', v_mod, null);
  end if;
end $$;

create or replace function public.mod_resolve_report(p_report uuid, p_status public.report_status, p_note text default null)
returns void language plpgsql security definer set search_path = public as $$
declare v_mod uuid := public._require_moderator();
begin
  update public.reports set status = p_status, resolved_by = v_mod, resolved_at = now(), resolution_note = left(p_note, 500)
   where id = p_report;
  insert into public.moderation_audit (moderator_id, action, target_id, note)
  values (v_mod, 'resolve_report', p_report::text, p_status::text);
end $$;

create or replace function public.mod_hide_message(p_message bigint, p_hidden boolean default true)
returns void language plpgsql security definer set search_path = public as $$
declare v_mod uuid := public._require_moderator();
begin
  update public.messages set is_hidden = p_hidden where id = p_message;
  insert into public.moderation_audit (moderator_id, action, target_id) values (v_mod, 'hide_message', p_message::text);
end $$;

-- Student ID disclosure is deliberate, justified and logged.
create or replace function public.mod_reveal_student_id(p_user uuid, p_reason text)
returns text language plpgsql security definer set search_path = public as $$
declare v_mod uuid := public._require_moderator(); v_id text;
begin
  if char_length(btrim(coalesce(p_reason, ''))) < 5 then
    raise exception 'Give a reason (at least 5 characters). Access is logged.' using errcode = '22023';
  end if;
  select student_id into v_id from public.private_identity where user_id = p_user;
  insert into public.moderation_audit (moderator_id, action, target_id, note)
  values (v_mod, 'reveal_student_id', p_user::text, left(p_reason, 280));
  return v_id;
end $$;

-- Reported message preview for moderators (they are not chat members).
create or replace function public.mod_get_message(p_message bigint)
returns table (id bigint, body text, sender_id uuid, sender_name text, activity_title text, created_at timestamptz, is_hidden boolean)
language sql stable security definer set search_path = public as $$
  select m.id, m.body, m.sender_id, p.display_name, a.title, m.created_at, m.is_hidden
    from public.messages m join public.profiles p on p.id = m.sender_id
    join public.chat_groups g on g.id = m.group_id join public.activities a on a.id = g.activity_id
   where m.id = p_message and public.is_moderator()
$$;

-- ───────────────────────── function privileges ─────────────────────────
revoke execute on all functions in schema public from public, anon;
grant execute on all functions in schema public to authenticated;
-- Internal helpers are not part of the API surface.
revoke execute on function public._notify(uuid, public.notification_type, uuid, uuid, jsonb) from authenticated;
revoke execute on function public._remove_member(uuid, uuid, public.join_status) from authenticated;
revoke execute on function public._people_cards(uuid[]) from authenticated;
revoke execute on function public.handle_new_user() from authenticated;

-- ───────────────────────── storage ─────────────────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('avatars', 'avatars', true, 3145728, array['image/jpeg','image/png','image/webp']),
  ('covers', 'covers', true, 5242880, array['image/jpeg','image/png','image/webp']),
  ('chat-attachments', 'chat-attachments', false, 20971520,
    array['image/jpeg','image/png','image/webp','image/gif','application/pdf','video/mp4','video/webm'])
on conflict (id) do nothing;

create or replace function public.try_uuid(p text) returns uuid
language plpgsql immutable as $$
begin return p::uuid; exception when others then return null; end $$;
grant execute on function public.try_uuid(text) to authenticated;

create policy "own folder write avatars" on storage.objects for insert to authenticated
  with check (bucket_id in ('avatars', 'covers') and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own folder update avatars" on storage.objects for update to authenticated
  using (bucket_id in ('avatars', 'covers') and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own folder delete avatars" on storage.objects for delete to authenticated
  using (bucket_id in ('avatars', 'covers') and (storage.foldername(name))[1] = auth.uid()::text);

-- Chat files: <group_id>/<sender_id>/<file>. Only members of that group can read or upload.
create policy "chat members read attachments" on storage.objects for select to authenticated
  using (bucket_id = 'chat-attachments' and public.is_chat_member(public.try_uuid((storage.foldername(name))[1])));
create policy "chat members upload attachments" on storage.objects for insert to authenticated
  with check (bucket_id = 'chat-attachments'
              and public.is_chat_member(public.try_uuid((storage.foldername(name))[1]))
              and (storage.foldername(name))[2] = auth.uid()::text);

-- ───────────────────────── realtime ─────────────────────────
alter publication supabase_realtime add table public.messages, public.notifications;
