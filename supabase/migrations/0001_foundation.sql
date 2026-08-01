-- ============================================================================
--  0001 — FOUNDATION: profiles, tutor profiles, roles, RLS helpers
--
--  Safe to run on the existing Elevate project: every statement is written to
--  be re-runnable (IF NOT EXISTS / CREATE OR REPLACE / DROP POLICY IF EXISTS).
-- ============================================================================

create extension if not exists "pgcrypto";
create extension if not exists "btree_gist";

-- ----------------------------------------------------------------------------
--  PROFILES — one row per human, created automatically on sign-up.
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  full_name   text,
  email       text,
  role        text not null default 'student' check (role in ('student','tutor','admin')),
  avatar_url  text,
  bio         text,
  created_at  timestamptz not null default now()
);

-- Columns added by this version of the schema. Additive so an existing
-- deployment upgrades in place without losing data.
alter table public.profiles add column if not exists headline      text;
alter table public.profiles add column if not exists phone         text;
alter table public.profiles add column if not exists timezone      text not null default 'Europe/London';
alter table public.profiles add column if not exists year_group    text;   -- "Year 11", "Year 13", "Undergraduate"
alter table public.profiles add column if not exists school        text;
alter table public.profiles add column if not exists target_grades text;
alter table public.profiles add column if not exists guardian_email text;
alter table public.profiles add column if not exists onboarded_at  timestamptz;
alter table public.profiles add column if not exists last_seen_at  timestamptz;
alter table public.profiles add column if not exists updated_at    timestamptz not null default now();

-- ----------------------------------------------------------------------------
--  TUTOR PROFILES — the public-facing tutor record (rate, subjects, stats).
--  Split from `profiles` so student rows stay small and tutor fields can be
--  read publicly without exposing student data.
-- ----------------------------------------------------------------------------
create table if not exists public.tutor_profiles (
  id                    uuid primary key references public.profiles(id) on delete cascade,
  slug                  text unique not null,
  tagline               text,
  approach              text,
  hourly_rate_pence     integer not null default 2750,
  subjects              text[] not null default '{}',
  levels                text[] not null default '{}',
  exam_boards           text[] not null default '{}',
  qualifications        text[] not null default '{}',
  languages             text[] not null default '{English}',
  years_experience      integer not null default 0,
  sessions_taught       integer not null default 0,
  students_taught       integer not null default 0,
  rating                numeric(2,1),
  review_count          integer not null default 0,
  is_accepting_students boolean not null default true,
  is_published          boolean not null default false,
  min_notice_hours      integer not null default 12,   -- how far ahead bookings must be made
  buffer_minutes        integer not null default 0,    -- gap enforced between sessions
  badge                 text,
  display_order         integer not null default 100,
  intro_video_url       text,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);

create index if not exists tutor_profiles_published_idx
  on public.tutor_profiles(is_published, display_order);

-- ----------------------------------------------------------------------------
--  Auto-create a profile row whenever someone signs up.
-- ----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email, avatar_url)
  values (
    new.id,
    coalesce(
      nullif(new.raw_user_meta_data->>'full_name', ''),
      nullif(new.raw_user_meta_data->>'name', ''),
      split_part(coalesce(new.email, ''), '@', 1)
    ),
    new.email,
    nullif(new.raw_user_meta_data->>'avatar_url', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Keep updated_at honest without the client having to remember.
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_touch on public.profiles;
create trigger profiles_touch before update on public.profiles
  for each row execute procedure public.touch_updated_at();

drop trigger if exists tutor_profiles_touch on public.tutor_profiles;
create trigger tutor_profiles_touch before update on public.tutor_profiles
  for each row execute procedure public.touch_updated_at();

-- ----------------------------------------------------------------------------
--  RLS HELPERS
--  SECURITY DEFINER so a policy on `profiles` can read `profiles` without
--  recursing through its own policies.
-- ----------------------------------------------------------------------------
create or replace function public.current_role()
returns text language sql security definer set search_path = public stable as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.is_tutor()
returns boolean language sql security definer set search_path = public stable as $$
  select coalesce(public.current_role() in ('tutor','admin'), false);
$$;

create or replace function public.is_admin()
returns boolean language sql security definer set search_path = public stable as $$
  select coalesce(public.current_role() = 'admin', false);
$$;

-- ----------------------------------------------------------------------------
--  ROW-LEVEL SECURITY
-- ----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.tutor_profiles enable row level security;

drop policy if exists "profiles: read own" on public.profiles;
drop policy if exists "profiles: read tutors (public)" on public.profiles;
drop policy if exists "profiles: tutors read all" on public.profiles;
drop policy if exists "profiles: update own" on public.profiles;
drop policy if exists "profiles: staff read all" on public.profiles;
drop policy if exists "profiles: read counterparties" on public.profiles;

-- Everyone (including logged-out visitors) can read tutor rows: the public
-- tutor directory needs them. Student rows are never covered by this policy.
create policy "profiles: read tutors (public)"
  on public.profiles for select
  using ( role in ('tutor','admin') );

create policy "profiles: read own"
  on public.profiles for select
  using ( id = auth.uid() );

-- NOTE: the policy letting a tutor read the profile of a student who booked
-- them lives in 0002, because it references public.bookings.

create policy "profiles: update own"
  on public.profiles for update
  using ( id = auth.uid() )
  with check ( id = auth.uid() );

-- Nobody promotes themselves. Role changes go through the SQL editor or an
-- admin, never through the browser client.
create or replace function public.lock_role()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (new.role is distinct from old.role) and not public.is_admin() then
    raise exception 'Roles can only be changed by an administrator.';
  end if;
  return new;
end;
$$;

drop trigger if exists lock_role_trigger on public.profiles;
create trigger lock_role_trigger
  before update on public.profiles
  for each row execute procedure public.lock_role();

-- Tutor profiles: published ones are world-readable (the marketing site reads
-- them with the anon key); a tutor may edit only their own row.
drop policy if exists "tutor_profiles: read published" on public.tutor_profiles;
drop policy if exists "tutor_profiles: manage own" on public.tutor_profiles;
drop policy if exists "tutor_profiles: admin all" on public.tutor_profiles;

create policy "tutor_profiles: read published"
  on public.tutor_profiles for select
  using ( is_published or id = auth.uid() or public.is_admin() );

create policy "tutor_profiles: manage own"
  on public.tutor_profiles for update
  using ( id = auth.uid() or public.is_admin() )
  with check ( id = auth.uid() or public.is_admin() );

create policy "tutor_profiles: admin all"
  on public.tutor_profiles for insert
  with check ( id = auth.uid() or public.is_admin() );
