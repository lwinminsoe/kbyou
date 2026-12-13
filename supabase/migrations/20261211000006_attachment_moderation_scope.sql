-- Release fix: moderators read private chat files only as evidence for a report.
--
-- Before: can_read_attachment let any moderator read every attachment in every private group chat.
-- After:  a moderator can read an attachment only when its message has been reported. Members keep access
--         to attachments of visible messages in their own groups (unchanged).
-- Also: a message can be reported only by someone who can read it (a member of that chat), so a report
--       cannot be used to expose a message from a group the reporter is not in.

create or replace function public.can_read_attachment(p_path text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1
      from public.message_attachments a
      join public.messages m on m.id = a.message_id
     where a.storage_path = p_path
       and (
         (not m.is_hidden and public.is_chat_member(a.group_id))
         or (public.is_moderator() and exists (
               select 1 from public.reports r
                where r.target_type = 'message' and r.target_id = m.id::text))
       )
  )
$$;

create or replace function public.guard_report() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_n int;
begin
  select count(*) into v_n from public.reports where reporter_id = new.reporter_id and created_at > now() - interval '24 hours';
  if v_n >= 10 then
    raise exception 'Report limit reached for today. A moderator will review your earlier reports.' using errcode = 'P0001';
  end if;
  if new.target_type = 'message' and not (
       new.target_id ~ '^[0-9]{1,18}$'
       and exists (select 1 from public.messages m
                    join public.chat_members cm on cm.group_id = m.group_id and cm.user_id = new.reporter_id
                    where m.id = new.target_id::bigint)) then
    raise exception 'You can only report messages in your own chats.' using errcode = '42501';
  end if;
  new.status := 'open'; new.resolved_by := null; new.resolved_at := null; new.resolution_note := null;
  return new;
end $$;
