-- ============================================================================
--  0005 — ENGAGEMENT: reviews, shared resources, notifications.
-- ============================================================================

-- ----------------------------------------------------------------------------
--  REVIEWS — one per completed session, written by the student.
-- ----------------------------------------------------------------------------
create table if not exists public.reviews (
  id         uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references public.bookings(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  tutor_id   uuid not null references public.profiles(id) on delete cascade,
  rating     smallint not null check (rating between 1 and 5),
  comment    text,
  outcome    text,                       -- "Maths D → A*" — shown on the results page
  is_public  boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists reviews_tutor_idx on public.reviews(tutor_id, created_at desc);

-- Roll the average back onto the tutor's public profile.
create or replace function public.refresh_tutor_rating()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_tutor uuid := coalesce(new.tutor_id, old.tutor_id);
begin
  update public.tutor_profiles t
     set rating = sub.avg_rating,
         review_count = sub.n
    from (
      select round(avg(rating)::numeric, 1) as avg_rating, count(*)::int as n
      from public.reviews where tutor_id = v_tutor
    ) sub
   where t.id = v_tutor;
  return null;
end;
$$;

drop trigger if exists reviews_refresh_rating on public.reviews;
create trigger reviews_refresh_rating after insert or update or delete on public.reviews
  for each row execute procedure public.refresh_tutor_rating();

-- ----------------------------------------------------------------------------
--  RESOURCES — worksheets, past papers and notes a tutor shares.
--  `student_id` null means "available to all of this tutor's students".
-- ----------------------------------------------------------------------------
create table if not exists public.resources (
  id          uuid primary key default gen_random_uuid(),
  tutor_id    uuid not null references public.profiles(id) on delete cascade,
  student_id  uuid references public.profiles(id) on delete cascade,
  booking_id  uuid references public.bookings(id) on delete set null,
  title       text not null,
  description text,
  url         text not null,
  kind        text not null default 'link' check (kind in ('link','pdf','worksheet','video','notes')),
  subject     text,
  created_at  timestamptz not null default now()
);

create index if not exists resources_student_idx on public.resources(student_id, created_at desc);
create index if not exists resources_tutor_idx   on public.resources(tutor_id, created_at desc);

-- ----------------------------------------------------------------------------
--  NOTIFICATIONS — in-app bell. Written by triggers and Edge Functions.
-- ----------------------------------------------------------------------------
create table if not exists public.notifications (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles(id) on delete cascade,
  kind       text not null,             -- 'booking_created' | 'booking_cancelled' | 'message' | 'payment' | 'reminder'
  title      text not null,
  body       text,
  link       text,
  read_at    timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists notifications_user_idx on public.notifications(user_id, created_at desc);

-- Tell the tutor when a session lands, and the student when one is cancelled.
create or replace function public.notify_on_booking_change()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_student_name text;
  v_tutor_name   text;
  v_when         text;
begin
  select full_name into v_student_name from public.profiles where id = new.student_id;
  select full_name into v_tutor_name   from public.profiles where id = new.tutor_id;
  v_when := to_char(new.starts_at at time zone 'Europe/London', 'Dy DD Mon "at" HH12:MI AM');

  if tg_op = 'INSERT' then
    insert into public.notifications (user_id, kind, title, body, link)
    values (
      new.tutor_id, 'booking_created',
      'New session booked',
      coalesce(v_student_name, 'A student') || ' booked ' || new.subject || ' — ' || v_when,
      '/app/sessions'
    );
  elsif tg_op = 'UPDATE' and new.status = 'cancelled' and old.status is distinct from 'cancelled' then
    insert into public.notifications (user_id, kind, title, body, link)
    select
      case when new.cancelled_by = new.student_id then new.tutor_id else new.student_id end,
      'booking_cancelled',
      'Session cancelled',
      new.subject || ' on ' || v_when || ' was cancelled.',
      '/app/sessions';
  end if;

  return null;
end;
$$;

drop trigger if exists bookings_notify on public.bookings;
create trigger bookings_notify after insert or update on public.bookings
  for each row execute procedure public.notify_on_booking_change();

-- ============================================================================
--  ROW-LEVEL SECURITY
-- ============================================================================
alter table public.reviews       enable row level security;
alter table public.resources     enable row level security;
alter table public.notifications enable row level security;

drop policy if exists "reviews: public read" on public.reviews;
drop policy if exists "reviews: student writes own" on public.reviews;

-- Public reviews power the marketing "Results" page for logged-out visitors.
create policy "reviews: public read" on public.reviews for select
  using ( is_public or student_id = auth.uid() or tutor_id = auth.uid() or public.is_admin() );

-- You can only review a session you actually attended, and only once it's done.
create policy "reviews: student writes own" on public.reviews for insert
  with check (
    student_id = auth.uid()
    and exists (
      select 1 from public.bookings b
      where b.id = booking_id and b.student_id = auth.uid() and b.status = 'completed'
    )
  );

drop policy if exists "reviews: edit own" on public.reviews;
create policy "reviews: edit own" on public.reviews for update
  using ( student_id = auth.uid() ) with check ( student_id = auth.uid() );

drop policy if exists "resources: visible to me" on public.resources;
drop policy if exists "resources: tutor writes" on public.resources;

create policy "resources: visible to me" on public.resources for select
  using (
    tutor_id = auth.uid()
    or student_id = auth.uid()
    or (
      student_id is null
      and exists (
        select 1 from public.bookings b
        where b.tutor_id = resources.tutor_id and b.student_id = auth.uid()
      )
    )
    or public.is_admin()
  );

create policy "resources: tutor writes" on public.resources for all
  using ( tutor_id = auth.uid() or public.is_admin() )
  with check ( tutor_id = auth.uid() or public.is_admin() );

drop policy if exists "notifications: own rows" on public.notifications;
create policy "notifications: own rows" on public.notifications for select using ( user_id = auth.uid() );
drop policy if exists "notifications: mark own read" on public.notifications;
create policy "notifications: mark own read" on public.notifications for update
  using ( user_id = auth.uid() ) with check ( user_id = auth.uid() );

do $$
begin
  alter publication supabase_realtime add table public.notifications;
exception when duplicate_object then null;
end $$;
