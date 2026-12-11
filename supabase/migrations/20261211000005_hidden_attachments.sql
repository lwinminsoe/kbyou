-- Release fix: attachments of hidden (moderated) messages must not stay readable by chat members.

-- One decision point for both the metadata row and the storage object.
-- Members: only attachments of visible messages in their groups. Moderators: any attachment (evidence for reports).
create or replace function public.can_read_attachment(p_path text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1
      from public.message_attachments a
      join public.messages m on m.id = a.message_id
     where a.storage_path = p_path
       and (public.is_moderator() or (not m.is_hidden and public.is_chat_member(a.group_id)))
  )
$$;
grant execute on function public.can_read_attachment(text) to authenticated;

drop policy if exists attachments_read on public.message_attachments;
create policy attachments_read on public.message_attachments for select to authenticated
  using (public.can_read_attachment(storage_path));

drop policy if exists "chat members read attachments" on storage.objects;
create policy "chat members read attachments" on storage.objects for select to authenticated
  using (bucket_id = 'chat-attachments' and public.can_read_attachment(name));
