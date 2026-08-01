-- ============================================================================
--  0003 — MESSAGING: conversations, realtime messages, read state.
--
--  The first version stored a (student_id, tutor_id) pair on every message and
--  a boolean `read` flag per row. That makes unread counts expensive and
--  attachments/system messages awkward. This migration introduces a proper
--  `conversations` table, moves existing messages onto it, and tracks read
--  state as a single "last read at" watermark per person per conversation.
-- ============================================================================

create table if not exists public.conversations (
  id                   uuid primary key default gen_random_uuid(),
  student_id           uuid not null references public.profiles(id) on delete cascade,
  tutor_id             uuid not null references public.profiles(id) on delete cascade,
  subject              text,
  last_message_at      timestamptz,
  last_message_preview text,
  last_sender_id       uuid references public.profiles(id) on delete set null,
  created_at           timestamptz not null default now(),
  unique (student_id, tutor_id)
);

create index if not exists conversations_student_idx on public.conversations(student_id, last_message_at desc);
create index if not exists conversations_tutor_idx   on public.conversations(tutor_id, last_message_at desc);

-- ----------------------------------------------------------------------------
--  MESSAGES
-- ----------------------------------------------------------------------------
create table if not exists public.messages (
  id          uuid primary key default gen_random_uuid(),
  student_id  uuid references public.profiles(id) on delete cascade,
  tutor_id    uuid references public.profiles(id) on delete cascade,
  sender_id   uuid not null references public.profiles(id) on delete cascade,
  body        text not null,
  read        boolean not null default false,
  created_at  timestamptz not null default now()
);

alter table public.messages add column if not exists conversation_id uuid references public.conversations(id) on delete cascade;
alter table public.messages add column if not exists kind            text not null default 'text';
alter table public.messages add column if not exists attachment_url  text;
alter table public.messages add column if not exists attachment_name text;
alter table public.messages add column if not exists booking_id      uuid references public.bookings(id) on delete set null;
alter table public.messages add column if not exists edited_at       timestamptz;
alter table public.messages add column if not exists deleted_at      timestamptz;

alter table public.messages drop constraint if exists messages_kind_check;
alter table public.messages add constraint messages_kind_check
  check (kind in ('text','file','system','call'));

-- The legacy pair columns become optional now that conversation_id is the link.
alter table public.messages alter column student_id drop not null;
alter table public.messages alter column tutor_id  drop not null;

-- Backfill: one conversation per historic (student, tutor) pair, then point
-- the old messages at it.
insert into public.conversations (student_id, tutor_id)
select distinct m.student_id, m.tutor_id
from public.messages m
where m.student_id is not null
  and m.tutor_id is not null
  and m.conversation_id is null
on conflict (student_id, tutor_id) do nothing;

update public.messages m
   set conversation_id = c.id
  from public.conversations c
 where m.conversation_id is null
   and m.student_id = c.student_id
   and m.tutor_id = c.tutor_id;

-- Give every existing booking pair a conversation so the inbox is never empty
-- for someone who has a session lined up.
insert into public.conversations (student_id, tutor_id)
select distinct b.student_id, b.tutor_id
from public.bookings b
on conflict (student_id, tutor_id) do nothing;

create index if not exists messages_conversation_idx
  on public.messages(conversation_id, created_at desc);

-- ----------------------------------------------------------------------------
--  READ STATE — one watermark row per participant per conversation.
-- ----------------------------------------------------------------------------
create table if not exists public.conversation_reads (
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id         uuid not null references public.profiles(id) on delete cascade,
  last_read_at    timestamptz not null default now(),
  primary key (conversation_id, user_id)
);

-- ----------------------------------------------------------------------------
--  Keep the conversation row's preview/ordering in sync on every new message.
-- ----------------------------------------------------------------------------
create or replace function public.bump_conversation()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  update public.conversations
     set last_message_at      = new.created_at,
         last_message_preview = left(
           case when new.kind = 'file' then coalesce(new.attachment_name, 'Attachment') else new.body end,
           140
         ),
         last_sender_id       = new.sender_id
   where id = new.conversation_id;

  -- The sender has by definition read their own message.
  insert into public.conversation_reads (conversation_id, user_id, last_read_at)
  values (new.conversation_id, new.sender_id, new.created_at)
  on conflict (conversation_id, user_id) do update set last_read_at = excluded.last_read_at;

  return new;
end;
$$;

drop trigger if exists messages_bump_conversation on public.messages;
create trigger messages_bump_conversation after insert on public.messages
  for each row execute procedure public.bump_conversation();

-- ----------------------------------------------------------------------------
--  RPCs the client uses
-- ----------------------------------------------------------------------------

-- Open (or lazily create) the thread between a student and a tutor. Returns
-- the conversation id. The caller must be one of the two participants.
create or replace function public.get_or_create_conversation(p_student_id uuid, p_tutor_id uuid)
returns uuid
language plpgsql security definer set search_path = public
as $$
declare
  v_id uuid;
begin
  if auth.uid() is null or (auth.uid() <> p_student_id and auth.uid() <> p_tutor_id) then
    raise exception 'You are not a participant in this conversation.';
  end if;

  insert into public.conversations (student_id, tutor_id)
  values (p_student_id, p_tutor_id)
  on conflict (student_id, tutor_id) do update set student_id = excluded.student_id
  returning id into v_id;

  return v_id;
end;
$$;

grant execute on function public.get_or_create_conversation(uuid, uuid) to authenticated;

-- Unread count per conversation for the calling user, used for inbox badges.
create or replace function public.my_unread_counts()
returns table (conversation_id uuid, unread integer)
language sql security definer set search_path = public stable
as $$
  select c.id,
         (
           select count(*)::int
           from public.messages m
           where m.conversation_id = c.id
             and m.sender_id <> auth.uid()
             and m.deleted_at is null
             and m.created_at > coalesce(r.last_read_at, 'epoch'::timestamptz)
         )
  from public.conversations c
  left join public.conversation_reads r
    on r.conversation_id = c.id and r.user_id = auth.uid()
  where c.student_id = auth.uid() or c.tutor_id = auth.uid();
$$;

grant execute on function public.my_unread_counts() to authenticated;

-- Mark a thread read up to now.
create or replace function public.mark_conversation_read(p_conversation_id uuid)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if not exists (
    select 1 from public.conversations c
    where c.id = p_conversation_id
      and (c.student_id = auth.uid() or c.tutor_id = auth.uid())
  ) then
    raise exception 'Not a participant in this conversation.';
  end if;

  insert into public.conversation_reads (conversation_id, user_id, last_read_at)
  values (p_conversation_id, auth.uid(), now())
  on conflict (conversation_id, user_id) do update set last_read_at = now();
end;
$$;

grant execute on function public.mark_conversation_read(uuid) to authenticated;

-- ============================================================================
--  ROW-LEVEL SECURITY
-- ============================================================================
alter table public.conversations       enable row level security;
alter table public.messages            enable row level security;
alter table public.conversation_reads  enable row level security;

drop policy if exists "conversations: participants read" on public.conversations;
drop policy if exists "conversations: participants write" on public.conversations;
create policy "conversations: participants read" on public.conversations for select
  using ( student_id = auth.uid() or tutor_id = auth.uid() or public.is_admin() );
create policy "conversations: participants write" on public.conversations for insert
  with check ( student_id = auth.uid() or tutor_id = auth.uid() );

drop policy if exists "messages: participants read" on public.messages;
drop policy if exists "messages: participants send" on public.messages;
drop policy if exists "messages: mark read" on public.messages;
drop policy if exists "messages: edit own" on public.messages;

create policy "messages: participants read" on public.messages for select
  using (
    exists (
      select 1 from public.conversations c
      where c.id = messages.conversation_id
        and (c.student_id = auth.uid() or c.tutor_id = auth.uid())
    )
    or public.is_admin()
  );

-- You may only send as yourself, and only into a thread you belong to.
create policy "messages: participants send" on public.messages for insert
  with check (
    sender_id = auth.uid()
    and exists (
      select 1 from public.conversations c
      where c.id = conversation_id
        and (c.student_id = auth.uid() or c.tutor_id = auth.uid())
    )
  );

-- Editing/soft-deleting is limited to your own messages.
create policy "messages: edit own" on public.messages for update
  using ( sender_id = auth.uid() )
  with check ( sender_id = auth.uid() );

drop policy if exists "reads: own rows" on public.conversation_reads;
create policy "reads: own rows" on public.conversation_reads for all
  using ( user_id = auth.uid() )
  with check ( user_id = auth.uid() );

-- ============================================================================
--  REALTIME
-- ============================================================================
do $$
begin
  alter publication supabase_realtime add table public.messages;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.conversations;
exception when duplicate_object then null;
end $$;
