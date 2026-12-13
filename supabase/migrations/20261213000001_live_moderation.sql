-- Moderation reaches chats that are already open.
-- Hiding (or restoring) a message stamps its chat group. Members viewing the chat receive that row change over
-- Realtime (RLS: only members can read their group) and reload the message list, which RLS filters again, so a
-- hidden message disappears without a reload and nothing hidden is ever sent to them.
alter table public.chat_groups add column moderated_at timestamptz;
alter publication supabase_realtime add table public.chat_groups;

create or replace function public.mod_hide_message(p_message bigint, p_hidden boolean default true)
returns void language plpgsql security definer set search_path = public as $$
declare v_mod uuid := public._require_moderator();
begin
  update public.messages set is_hidden = p_hidden where id = p_message;
  update public.chat_groups set moderated_at = now()
   where id = (select group_id from public.messages where id = p_message);
  insert into public.moderation_audit (moderator_id, action, target_id) values (v_mod, 'hide_message', p_message::text);
end $$;
