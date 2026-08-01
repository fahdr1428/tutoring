-- ============================================================================
--  0004 — BILLING: plans, Stripe subscriptions, payments and lesson credits.
--
--  Money model
--  -----------
--  Students buy *lesson credits*, either as a monthly plan (credits top up
--  each billing period) or as a one-off pack. Booking a session spends one
--  credit; cancelling in good time returns it. Every movement is an immutable
--  row in `credit_ledger`, so a balance is always explainable — which matters
--  the first time a parent asks where their money went.
--
--  Stripe is the source of truth for money. This schema only ever *reflects*
--  what Stripe confirms, and only the webhook (service role) may write it.
-- ============================================================================

-- ----------------------------------------------------------------------------
--  PLANS — the pricing table. World-readable so the public pricing page can
--  render from the database instead of hard-coded JSX.
-- ----------------------------------------------------------------------------
create table if not exists public.plans (
  id                  text primary key,             -- 'payg' | 'starter' | 'growth' | 'elite'
  name                text not null,
  tagline             text,
  description         text,
  price_pence         integer not null,
  currency            text not null default 'gbp',
  interval            text not null default 'month' check (interval in ('month','one_time')),
  credits_granted     integer not null default 0,   -- lesson credits per period
  session_minutes     integer not null default 60,
  effective_rate_text text,                         -- e.g. "£26.00 / hour"
  features            jsonb not null default '[]'::jsonb,
  badge               text,                         -- "Most popular"
  is_active           boolean not null default true,
  sort_order          integer not null default 100,
  stripe_price_id     text,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

drop trigger if exists plans_touch on public.plans;
create trigger plans_touch before update on public.plans
  for each row execute procedure public.touch_updated_at();

-- ----------------------------------------------------------------------------
--  STRIPE CUSTOMER MAPPING — one Stripe customer per user, created lazily.
-- ----------------------------------------------------------------------------
create table if not exists public.stripe_customers (
  user_id            uuid primary key references public.profiles(id) on delete cascade,
  stripe_customer_id text not null unique,
  created_at         timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
--  SUBSCRIPTIONS — mirrors the Stripe subscription object.
-- ----------------------------------------------------------------------------
create table if not exists public.subscriptions (
  id                     uuid primary key default gen_random_uuid(),
  user_id                uuid not null references public.profiles(id) on delete cascade,
  plan_id                text references public.plans(id) on delete set null,
  stripe_subscription_id text unique,
  stripe_customer_id     text,
  status                 text not null default 'incomplete'
                         check (status in ('incomplete','trialing','active','past_due','canceled','unpaid','paused')),
  current_period_start   timestamptz,
  current_period_end     timestamptz,
  cancel_at_period_end   boolean not null default false,
  cancelled_at           timestamptz,
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now()
);

create unique index if not exists subscriptions_one_active_per_user
  on public.subscriptions(user_id) where status in ('trialing','active','past_due');

create index if not exists subscriptions_user_idx on public.subscriptions(user_id, created_at desc);

drop trigger if exists subscriptions_touch on public.subscriptions;
create trigger subscriptions_touch before update on public.subscriptions
  for each row execute procedure public.touch_updated_at();

-- ----------------------------------------------------------------------------
--  PAYMENTS — a receipt line for anything the student was charged.
-- ----------------------------------------------------------------------------
create table if not exists public.payments (
  id                       uuid primary key default gen_random_uuid(),
  user_id                  uuid not null references public.profiles(id) on delete cascade,
  plan_id                  text references public.plans(id) on delete set null,
  booking_id               uuid references public.bookings(id) on delete set null,
  kind                     text not null default 'subscription'
                           check (kind in ('subscription','credit_pack','session','service')),
  amount_pence             integer not null,
  currency                 text not null default 'gbp',
  status                   text not null default 'pending'
                           check (status in ('pending','succeeded','failed','refunded')),
  description              text,
  receipt_url              text,
  stripe_checkout_id       text unique,
  stripe_payment_intent_id text,
  stripe_invoice_id        text,
  created_at               timestamptz not null default now()
);

create index if not exists payments_user_idx on public.payments(user_id, created_at desc);

-- ----------------------------------------------------------------------------
--  CREDIT LEDGER — append-only. Positive delta grants, negative delta spends.
-- ----------------------------------------------------------------------------
create table if not exists public.credit_ledger (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles(id) on delete cascade,
  delta       integer not null,
  reason      text not null,           -- 'plan_renewal' | 'credit_pack' | 'booking' | 'cancellation_refund' | 'manual'
  booking_id  uuid references public.bookings(id) on delete set null,
  payment_id  uuid references public.payments(id) on delete set null,
  note        text,
  expires_at  timestamptz,             -- unused credits can be time-limited
  created_at  timestamptz not null default now()
);

-- Idempotency key for anything granted in response to a Stripe event. Stripe
-- retries webhooks, so a renewal must never be able to grant credits twice.
alter table public.credit_ledger add column if not exists stripe_ref text;

create index if not exists credit_ledger_user_idx on public.credit_ledger(user_id, created_at desc);

-- A partial unique index on the Stripe object id makes the retry a no-op.
-- (Deliberately not a date-based key: date_trunc on a timestamptz is STABLE,
-- not IMMUTABLE, so Postgres refuses to index it.)
create unique index if not exists credit_ledger_stripe_ref_idx
  on public.credit_ledger(stripe_ref)
  where stripe_ref is not null;

create or replace function public.credit_balance(p_user_id uuid default auth.uid())
returns integer language sql security definer set search_path = public stable as $$
  select coalesce(sum(delta), 0)::int
  from public.credit_ledger
  where user_id = p_user_id
    and (expires_at is null or expires_at > now());
$$;

grant execute on function public.credit_balance(uuid) to authenticated;

-- ============================================================================
--  BOOKING WITH CREDITS
--  One transaction: verify the caller, check the slot is still free, spend a
--  credit, create the session. Doing this in the database removes the classic
--  race where two students book the same slot a second apart.
-- ============================================================================
create or replace function public.book_session(
  p_tutor_id  uuid,
  p_starts_at timestamptz,
  p_subject   text,
  p_level     text default null,
  p_goals     text default null,
  p_duration_minutes integer default 60
)
returns public.bookings
language plpgsql security definer set search_path = public
as $$
declare
  v_student uuid := auth.uid();
  v_balance integer;
  v_rate    integer;
  v_booking public.bookings;
begin
  if v_student is null then
    raise exception 'You must be signed in to book a session.' using errcode = '28000';
  end if;

  if p_starts_at <= now() then
    raise exception 'That time has already passed. Please pick a later slot.';
  end if;

  if not exists (select 1 from public.profiles where id = p_tutor_id and role in ('tutor','admin')) then
    raise exception 'That tutor is not available for booking.';
  end if;

  -- Is the requested time still one of the tutor's free slots?
  if not exists (
    select 1 from public.get_available_slots(
      p_tutor_id,
      (p_starts_at at time zone 'UTC')::date - 1,
      (p_starts_at at time zone 'UTC')::date + 1,
      p_duration_minutes
    ) s
    where s.slot_start = p_starts_at
  ) then
    raise exception 'That slot has just been taken. Please choose another time.';
  end if;

  select coalesce(hourly_rate_pence, 2750) into v_rate
  from public.tutor_profiles where id = p_tutor_id;

  v_balance := public.credit_balance(v_student);

  insert into public.bookings (
    student_id, tutor_id, subject, level, goals,
    starts_at, ends_at, duration_minutes,
    price_pence, status, payment_status, credits_used
  )
  values (
    v_student, p_tutor_id, p_subject, p_level, p_goals,
    p_starts_at,
    p_starts_at + make_interval(mins => p_duration_minutes),
    p_duration_minutes,
    round(coalesce(v_rate, 2750) * p_duration_minutes / 60.0),
    case when v_balance > 0 then 'upcoming' else 'pending_payment' end,
    case when v_balance > 0 then 'credit'   else 'unpaid' end,
    case when v_balance > 0 then 1 else 0 end
  )
  returning * into v_booking;

  if v_balance > 0 then
    insert into public.credit_ledger (user_id, delta, reason, booking_id, note)
    values (v_student, -1, 'booking', v_booking.id, p_subject);
  end if;

  return v_booking;
end;
$$;

grant execute on function public.book_session(uuid, timestamptz, text, text, text, integer) to authenticated;

-- ----------------------------------------------------------------------------
--  CANCELLATION — full credit back if cancelled with enough notice.
-- ----------------------------------------------------------------------------
create or replace function public.cancel_booking(p_booking_id uuid, p_reason text default null)
returns public.bookings
language plpgsql security definer set search_path = public
as $$
declare
  v_booking public.bookings;
  v_free_cancel_hours integer := 24;
begin
  select * into v_booking from public.bookings where id = p_booking_id;
  if v_booking.id is null then
    raise exception 'Session not found.';
  end if;
  if auth.uid() not in (v_booking.student_id, v_booking.tutor_id) and not public.is_admin() then
    raise exception 'You cannot cancel this session.';
  end if;
  if v_booking.status in ('cancelled','completed') then
    return v_booking;
  end if;

  -- Refund the credit when the student gave notice, or whenever the tutor is
  -- the one cancelling — a student should never lose a credit for that.
  if v_booking.credits_used > 0
     and (v_booking.starts_at > now() + make_interval(hours => v_free_cancel_hours)
          or auth.uid() = v_booking.tutor_id
          or public.is_admin())
  then
    insert into public.credit_ledger (user_id, delta, reason, booking_id, note)
    values (v_booking.student_id, v_booking.credits_used, 'cancellation_refund', v_booking.id, p_reason);
  end if;

  update public.bookings
     set status = 'cancelled',
         cancelled_at = now(),
         cancelled_by = auth.uid(),
         cancel_reason = p_reason
   where id = p_booking_id
  returning * into v_booking;

  return v_booking;
end;
$$;

grant execute on function public.cancel_booking(uuid, text) to authenticated;

-- ============================================================================
--  ROW-LEVEL SECURITY
--  Reads: your own rows. Writes: nobody from the browser — only the Stripe
--  webhook, which runs with the service-role key and bypasses RLS entirely.
-- ============================================================================
alter table public.plans            enable row level security;
alter table public.stripe_customers enable row level security;
alter table public.subscriptions    enable row level security;
alter table public.payments         enable row level security;
alter table public.credit_ledger    enable row level security;

drop policy if exists "plans: public read" on public.plans;
create policy "plans: public read" on public.plans for select using ( is_active or public.is_admin() );

drop policy if exists "stripe_customers: read own" on public.stripe_customers;
create policy "stripe_customers: read own" on public.stripe_customers for select using ( user_id = auth.uid() );

drop policy if exists "subscriptions: read own" on public.subscriptions;
create policy "subscriptions: read own" on public.subscriptions for select
  using ( user_id = auth.uid() or public.is_admin() );

drop policy if exists "payments: read own" on public.payments;
create policy "payments: read own" on public.payments for select
  using ( user_id = auth.uid() or public.is_admin() );

drop policy if exists "credit_ledger: read own" on public.credit_ledger;
create policy "credit_ledger: read own" on public.credit_ledger for select
  using ( user_id = auth.uid() or public.is_admin() );

do $$
begin
  alter publication supabase_realtime add table public.credit_ledger;
exception when duplicate_object then null;
end $$;
