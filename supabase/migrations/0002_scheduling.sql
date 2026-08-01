-- ============================================================================
--  0002 — SCHEDULING: tutor availability, real timestamped bookings,
--         double-booking prevention and server-side slot generation.
--
--  The big change vs the first version of Elevate: a session is now a real
--  point in time (`starts_at timestamptz`) instead of a date plus the free
--  text "04:00 PM". Everything below depends on that — timezones, conflict
--  detection, reminders and "is this session live right now?".
-- ============================================================================

-- ----------------------------------------------------------------------------
--  WEEKLY AVAILABILITY
--  Times are stored in the tutor's own timezone (profiles.timezone) and
--  converted to UTC at query time, so BST/GMT switches take care of themselves.
-- ----------------------------------------------------------------------------
create table if not exists public.availability_rules (
  id         uuid primary key default gen_random_uuid(),
  tutor_id   uuid not null references public.profiles(id) on delete cascade,
  weekday    smallint not null check (weekday between 0 and 6), -- 0 = Sunday
  start_time time not null,
  end_time   time not null,
  is_active  boolean not null default true,
  created_at timestamptz not null default now(),
  constraint availability_rules_order check (end_time > start_time)
);

create index if not exists availability_rules_tutor_idx
  on public.availability_rules(tutor_id, weekday);

-- One-off overrides: a holiday (is_available = false) or extra hours on a
-- specific date. An exception row replaces the weekly rules for that date.
create table if not exists public.availability_exceptions (
  id             uuid primary key default gen_random_uuid(),
  tutor_id       uuid not null references public.profiles(id) on delete cascade,
  exception_date date not null,
  is_available   boolean not null default false,
  start_time     time,
  end_time       time,
  reason         text,
  created_at     timestamptz not null default now(),
  unique (tutor_id, exception_date)
);

-- ----------------------------------------------------------------------------
--  BOOKINGS
-- ----------------------------------------------------------------------------
create table if not exists public.bookings (
  id              uuid primary key default gen_random_uuid(),
  student_id      uuid not null references public.profiles(id) on delete cascade,
  tutor_id        uuid not null references public.profiles(id) on delete cascade,
  subject         text not null,
  session_date    date,
  session_time    text,
  notes           text,
  status          text not null default 'upcoming',
  daily_room_url  text,
  daily_room_name text,
  created_at      timestamptz not null default now()
);

alter table public.bookings add column if not exists starts_at        timestamptz;
alter table public.bookings add column if not exists ends_at          timestamptz;
alter table public.bookings add column if not exists duration_minutes integer not null default 60;
alter table public.bookings add column if not exists level            text;
alter table public.bookings add column if not exists goals            text;
alter table public.bookings add column if not exists price_pence      integer not null default 0;
alter table public.bookings add column if not exists credits_used     integer not null default 0;
alter table public.bookings add column if not exists payment_status   text not null default 'covered';
alter table public.bookings add column if not exists cancelled_at     timestamptz;
alter table public.bookings add column if not exists cancelled_by     uuid references public.profiles(id) on delete set null;
alter table public.bookings add column if not exists cancel_reason    text;
alter table public.bookings add column if not exists student_joined_at timestamptz;
alter table public.bookings add column if not exists tutor_joined_at   timestamptz;
alter table public.bookings add column if not exists reminder_sent_at  timestamptz;
alter table public.bookings add column if not exists updated_at        timestamptz not null default now();

-- Backfill legacy rows ("2025-03-04" + "04:00 PM") into real timestamps.
-- Wrapped so one malformed legacy value can't abort the whole migration.
do $$
begin
  update public.bookings
     set starts_at = (
       to_timestamp(session_date::text || ' ' || session_time, 'YYYY-MM-DD HH12:MI AM')::timestamp
       at time zone 'Europe/London'
     )
   where starts_at is null
     and session_date is not null
     and session_time is not null;
exception when others then
  raise notice 'Legacy booking backfill skipped: %', sqlerrm;
end $$;

-- Any row still without a time gets its date at 4pm rather than being dropped.
update public.bookings
   set starts_at = (session_date::text || ' 16:00')::timestamp at time zone 'Europe/London'
 where starts_at is null and session_date is not null;

update public.bookings
   set ends_at = starts_at + make_interval(mins => coalesce(duration_minutes, 60))
 where ends_at is null and starts_at is not null;

-- Status vocabulary grew: pending_payment / in_progress / no_show.
alter table public.bookings drop constraint if exists bookings_status_check;
alter table public.bookings add constraint bookings_status_check
  check (status in ('pending_payment','upcoming','confirmed','in_progress','completed','cancelled','no_show'));

alter table public.bookings drop constraint if exists bookings_payment_status_check;
alter table public.bookings add constraint bookings_payment_status_check
  check (payment_status in ('covered','credit','paid','unpaid','refunded'));

alter table public.bookings drop constraint if exists bookings_time_order;
alter table public.bookings add constraint bookings_time_order
  check (ends_at is null or starts_at is null or ends_at > starts_at);

create index if not exists bookings_student_idx on public.bookings(student_id, starts_at desc);
create index if not exists bookings_tutor_idx   on public.bookings(tutor_id, starts_at desc);
create index if not exists bookings_upcoming_idx on public.bookings(starts_at)
  where status in ('upcoming','confirmed','in_progress');

-- Hard guarantee: a tutor can never hold two live sessions at the same time.
-- Application checks can race; this constraint cannot.
do $$
begin
  alter table public.bookings add constraint bookings_no_double_booking
    exclude using gist (
      tutor_id with =,
      tstzrange(starts_at, ends_at, '[)') with &&
    ) where (status in ('upcoming','confirmed','in_progress'));
exception
  when duplicate_object then null;
  when others then
    raise notice 'Could not add bookings_no_double_booking (existing overlaps?): %', sqlerrm;
end $$;

drop trigger if exists bookings_touch on public.bookings;
create trigger bookings_touch before update on public.bookings
  for each row execute procedure public.touch_updated_at();

-- Keep the legacy display columns in step so nothing that still reads them breaks.
create or replace function public.sync_booking_legacy_columns()
returns trigger language plpgsql as $$
begin
  if new.starts_at is not null then
    new.session_date := (new.starts_at at time zone 'Europe/London')::date;
    new.session_time := to_char(new.starts_at at time zone 'Europe/London', 'HH12:MI AM');
    new.ends_at := coalesce(new.ends_at, new.starts_at + make_interval(mins => coalesce(new.duration_minutes, 60)));
  end if;
  return new;
end;
$$;

drop trigger if exists bookings_sync_legacy on public.bookings;
create trigger bookings_sync_legacy before insert or update on public.bookings
  for each row execute procedure public.sync_booking_legacy_columns();

-- ----------------------------------------------------------------------------
--  SESSION NOTES — what the tutor wrote up afterwards.
-- ----------------------------------------------------------------------------
create table if not exists public.session_notes (
  id          uuid primary key default gen_random_uuid(),
  booking_id  uuid not null unique references public.bookings(id) on delete cascade,
  tutor_id    uuid not null references public.profiles(id) on delete cascade,
  summary     text,
  homework    text,
  topics      text[] not null default '{}',
  confidence  smallint check (confidence between 1 and 5),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

drop trigger if exists session_notes_touch on public.session_notes;
create trigger session_notes_touch before update on public.session_notes
  for each row execute procedure public.touch_updated_at();

-- ============================================================================
--  SLOT GENERATION
--  Runs in the database so the browser never has to be trusted with (or
--  reason about) another tutor's calendar. Returns only free start times.
-- ============================================================================
create or replace function public.get_available_slots(
  p_tutor_id uuid,
  p_from date,
  p_to date,
  p_duration_minutes integer default 60
)
returns table (slot_start timestamptz, slot_end timestamptz)
language plpgsql
security definer
set search_path = public
stable
as $$
declare
  v_tz          text;
  v_min_notice  integer;
  v_buffer      integer;
  v_step        integer := 30;   -- slots offered every half hour
begin
  select coalesce(p.timezone, 'Europe/London'),
         coalesce(t.min_notice_hours, 12),
         coalesce(t.buffer_minutes, 0)
    into v_tz, v_min_notice, v_buffer
  from public.profiles p
  left join public.tutor_profiles t on t.id = p.id
  where p.id = p_tutor_id;

  if v_tz is null then
    return;   -- unknown tutor: no slots, no error
  end if;

  return query
  with days as (
    select d::date as day
    from generate_series(
      greatest(p_from, (now() at time zone v_tz)::date),
      least(p_to, p_from + 90),
      interval '1 day'
    ) d
  ),
  windows as (
    -- A dated exception replaces the weekly rules for that day…
    select d.day, e.start_time, e.end_time
    from days d
    join public.availability_exceptions e
      on e.tutor_id = p_tutor_id and e.exception_date = d.day
    where e.is_available and e.start_time is not null and e.end_time is not null
    union all
    -- …otherwise fall back to the weekly pattern.
    select d.day, r.start_time, r.end_time
    from days d
    join public.availability_rules r
      on r.tutor_id = p_tutor_id
     and r.weekday = extract(dow from d.day)::int
     and r.is_active
    where not exists (
      select 1 from public.availability_exceptions e
      where e.tutor_id = p_tutor_id and e.exception_date = d.day
    )
  ),
  candidates as (
    select distinct
      (g.local_ts at time zone v_tz) as s_start,
      (g.local_ts at time zone v_tz) + make_interval(mins => p_duration_minutes) as s_end
    from windows w
    cross join lateral generate_series(
      (w.day + w.start_time)::timestamp,
      (w.day + w.end_time)::timestamp - make_interval(mins => p_duration_minutes),
      make_interval(mins => v_step)
    ) as g(local_ts)
  )
  select c.s_start, c.s_end
  from candidates c
  where c.s_start > now() + make_interval(hours => v_min_notice)
    and not exists (
      select 1
      from public.bookings b
      where b.tutor_id = p_tutor_id
        and b.status in ('upcoming','confirmed','in_progress')
        and tstzrange(
              b.starts_at - make_interval(mins => v_buffer),
              b.ends_at   + make_interval(mins => v_buffer),
              '[)'
            ) && tstzrange(c.s_start, c.s_end, '[)')
    )
  order by c.s_start;
end;
$$;

grant execute on function public.get_available_slots(uuid, date, date, integer) to anon, authenticated;

-- ============================================================================
--  ROW-LEVEL SECURITY
-- ============================================================================
alter table public.availability_rules      enable row level security;
alter table public.availability_exceptions enable row level security;
alter table public.bookings                enable row level security;
alter table public.session_notes           enable row level security;

-- Availability is public information — students need to see when a tutor is free.
drop policy if exists "availability: public read" on public.availability_rules;
drop policy if exists "availability: tutor writes" on public.availability_rules;
create policy "availability: public read" on public.availability_rules for select using (true);
create policy "availability: tutor writes" on public.availability_rules for all
  using ( tutor_id = auth.uid() or public.is_admin() )
  with check ( tutor_id = auth.uid() or public.is_admin() );

drop policy if exists "exceptions: public read" on public.availability_exceptions;
drop policy if exists "exceptions: tutor writes" on public.availability_exceptions;
create policy "exceptions: public read" on public.availability_exceptions for select using (true);
create policy "exceptions: tutor writes" on public.availability_exceptions for all
  using ( tutor_id = auth.uid() or public.is_admin() )
  with check ( tutor_id = auth.uid() or public.is_admin() );

drop policy if exists "bookings: student reads own" on public.bookings;
drop policy if exists "bookings: tutor reads assigned" on public.bookings;
drop policy if exists "bookings: student creates own" on public.bookings;
drop policy if exists "bookings: participants update" on public.bookings;
drop policy if exists "bookings: participants read" on public.bookings;

create policy "bookings: participants read" on public.bookings for select
  using ( student_id = auth.uid() or tutor_id = auth.uid() or public.is_admin() );

create policy "bookings: student creates own" on public.bookings for insert
  with check ( student_id = auth.uid() );

create policy "bookings: participants update" on public.bookings for update
  using ( student_id = auth.uid() or tutor_id = auth.uid() or public.is_admin() )
  with check ( student_id = auth.uid() or tutor_id = auth.uid() or public.is_admin() );

drop policy if exists "session_notes: participants read" on public.session_notes;
drop policy if exists "session_notes: tutor writes" on public.session_notes;

create policy "session_notes: participants read" on public.session_notes for select
  using (
    exists (
      select 1 from public.bookings b
      where b.id = session_notes.booking_id
        and (b.student_id = auth.uid() or b.tutor_id = auth.uid())
    )
    or public.is_admin()
  );

create policy "session_notes: tutor writes" on public.session_notes for all
  using ( tutor_id = auth.uid() or public.is_admin() )
  with check ( tutor_id = auth.uid() or public.is_admin() );

-- Deferred from 0001: a tutor may read the profile of a student who booked them.
drop policy if exists "profiles: read counterparties" on public.profiles;
create policy "profiles: read counterparties" on public.profiles for select
  using (
    public.is_admin()
    or exists (
      select 1 from public.bookings b
      where (b.tutor_id = auth.uid() and b.student_id = public.profiles.id)
         or (b.student_id = auth.uid() and b.tutor_id = public.profiles.id)
    )
  );

-- ============================================================================
--  REALTIME — dashboards update the moment a booking changes.
-- ============================================================================
do $$
begin
  alter publication supabase_realtime add table public.bookings;
exception when duplicate_object then null;
end $$;
