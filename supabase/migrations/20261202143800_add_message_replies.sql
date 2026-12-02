alter table public.messages
  add column if not exists reply_to_message_id uuid
  references public.messages(id) on delete set null;

create index if not exists messages_reply_to_message_id_idx
  on public.messages(reply_to_message_id);

drop policy if exists messages_insert_self_members on public.messages;
create policy messages_insert_self_members
  on public.messages
  for insert
  to authenticated
  with check (
    sender_id = (select auth.uid())
    and private.is_group_member(group_id)
    and (
      reply_to_message_id is null
      or exists (
        select 1
        from public.messages parent
        where parent.id = messages.reply_to_message_id
          and parent.group_id = messages.group_id
      )
    )
  );
