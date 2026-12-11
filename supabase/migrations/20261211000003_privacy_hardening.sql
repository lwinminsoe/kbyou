-- Privacy hardening found during the Phase 02 backend review.

-- 1. people_cards(ids) previously accepted any user id, which revealed the caller's overlap with
--    anyone's private preferences. Restrict to people the caller may legitimately see a card for:
--    discoverable people, existing connections, people with a pending request either way, and
--    people who opted into "go together" on an activity.
create or replace function public.people_cards(p_ids uuid[])
returns table (
  id uuid, display_name text, member_type public.member_type, faculty text, major text,
  academic_year smallint, avatar_path text, bio text, is_demo boolean, mbti text, zodiac text,
  shared_categories public.activity_category[], shared_languages text[], shared_availability text[],
  same_group_size boolean, same_faculty boolean, shared_activities integer, score integer
)
language sql stable security definer set search_path = public as $$
  select * from public._people_cards(array(
    select u from unnest(p_ids[1:100]) as u
     where not public.is_blocked_between(auth.uid(), u)
       and (
         exists (select 1 from public.comfort_prefs c where c.user_id = u and c.discoverable)
         or exists (select 1 from public.buddy_matches m where m.user_a = least(auth.uid(), u) and m.user_b = greatest(auth.uid(), u))
         or exists (select 1 from public.buddy_requests r where r.status = 'pending'
                     and ((r.from_user = auth.uid() and r.to_user = u) or (r.from_user = u and r.to_user = auth.uid())))
         or exists (select 1 from public.activity_join_requests j where j.user_id = u and j.looking_for_buddy and j.status in ('pending','approved'))
       )
  ))
$$;

-- 2. Never trust is_demo from client-supplied sign-up metadata. Demo flags are set by the seed only.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_name text := coalesce(nullif(btrim(new.raw_user_meta_data ->> 'display_name'), ''), split_part(new.email, '@', 1));
  v_type public.member_type := case when new.raw_user_meta_data ->> 'member_type' in ('student', 'teacher', 'staff')
                                    then (new.raw_user_meta_data ->> 'member_type')::public.member_type else 'student' end;
begin
  insert into public.profiles (id, display_name, member_type, is_demo) values (new.id, left(v_name, 60), v_type, false);
  insert into public.comfort_prefs (user_id) values (new.id);
  insert into public.private_identity (user_id) values (new.id);
  return new;
end $$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
