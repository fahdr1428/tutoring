-- ============================================================================
--  0006 — SEED: pricing plans and admin helpers.
--
--  Prices are in PENCE. Change them here and the pricing page, checkout and
--  receipts all follow — the app never hard-codes a number.
--
--  IMPORTANT: `stripe_price_id` is intentionally left NULL. After creating the
--  matching Prices in your Stripe dashboard, fill them in (see DEPLOYMENT.md,
--  "Connect Stripe"). Checkout refuses to run for a plan with no price id.
-- ============================================================================

insert into public.plans
  (id, name, tagline, description, price_pence, interval, credits_granted,
   session_minutes, effective_rate_text, badge, sort_order, features)
values
  (
    'payg',
    'Pay as you go',
    'One session at a time',
    'No commitment. Buy a single lesson credit whenever you need one — ideal before a mock or a one-off topic.',
    3200, 'one_time', 1, 60, '£32.00 per hour', null, 10,
    '["1 lesson credit (60 minutes)","Live video classroom","Message your tutor for 7 days","Session notes and homework","Credit never expires"]'::jsonb
  ),
  (
    'starter',
    'Starter',
    'Weekly momentum',
    'One lesson a week — the rhythm that actually moves a grade. Best for keeping on top of a single subject.',
    10800, 'month', 4, 60, '£27.00 per hour', null, 20,
    '["4 lesson credits every month","Live video classroom","Unlimited tutor messaging","Session notes and homework","Progress tracking","Cancel or reschedule free up to 24h"]'::jsonb
  ),
  (
    'growth',
    'Growth',
    'Two lessons a week',
    'Our most popular plan. Enough contact time to cover a full syllabus and still drill exam technique before papers.',
    20800, 'month', 8, 60, '£26.00 per hour', 'Most popular', 30,
    '["8 lesson credits every month","Everything in Starter","Priority booking on peak slots","Shared resource library","Half-term catch-up planning","Rollover of up to 2 unused credits"]'::jsonb
  ),
  (
    'elite',
    'Elite',
    'Exam-season intensity',
    'Three lessons a week plus application support. Built for Year 11 and Year 13 in the run-up to finals.',
    29400, 'month', 12, 60, '£24.50 per hour', null, 40,
    '["12 lesson credits every month","Everything in Growth","University application support","CV and interview coaching session","Direct WhatsApp line to your tutor","Guaranteed same-week rescheduling"]'::jsonb
  )
on conflict (id) do update set
  name                = excluded.name,
  tagline             = excluded.tagline,
  description         = excluded.description,
  price_pence         = excluded.price_pence,
  interval            = excluded.interval,
  credits_granted     = excluded.credits_granted,
  session_minutes     = excluded.session_minutes,
  effective_rate_text = excluded.effective_rate_text,
  badge               = excluded.badge,
  sort_order          = excluded.sort_order,
  features            = excluded.features;

-- ============================================================================
--  ADMIN HELPERS
--  Run these from the Supabase SQL editor — they are not callable from the
--  browser (no EXECUTE grant to `authenticated`).
-- ============================================================================

-- Promote someone to tutor and give them a public tutor profile in one step.
--   select public.promote_to_tutor('fahd@example.com', 'fahd', 'Founder & Lead Tutor');
create or replace function public.promote_to_tutor(
  p_email   text,
  p_slug    text,
  p_tagline text default null
)
returns uuid
language plpgsql security definer set search_path = public
as $$
declare
  v_id uuid;
begin
  select id into v_id from public.profiles where lower(email) = lower(p_email);
  if v_id is null then
    raise exception 'No profile found for %. Have they signed up yet?', p_email;
  end if;

  -- lock_role blocks self-promotion from the client; here we are deliberate.
  alter table public.profiles disable trigger lock_role_trigger;
  update public.profiles set role = 'tutor' where id = v_id;
  alter table public.profiles enable trigger lock_role_trigger;

  insert into public.tutor_profiles (id, slug, tagline, is_published)
  values (v_id, p_slug, p_tagline, true)
  on conflict (id) do update set
    slug = excluded.slug,
    tagline = coalesce(excluded.tagline, public.tutor_profiles.tagline),
    is_published = true;

  return v_id;
end;
$$;

revoke execute on function public.promote_to_tutor(text, text, text) from public, anon, authenticated;

-- Give a tutor a standard weekday-evening + weekend-morning timetable so the
-- booking calendar isn't empty on day one. Times are in the tutor's timezone.
--   select public.seed_default_availability('fahd@example.com');
create or replace function public.seed_default_availability(p_email text)
returns integer
language plpgsql security definer set search_path = public
as $$
declare
  v_id  uuid;
  v_n   integer := 0;
begin
  select id into v_id from public.profiles where lower(email) = lower(p_email);
  if v_id is null then
    raise exception 'No profile found for %', p_email;
  end if;

  delete from public.availability_rules where tutor_id = v_id;

  -- Monday–Friday, 16:00–21:00 (after school).
  insert into public.availability_rules (tutor_id, weekday, start_time, end_time)
  select v_id, d, time '16:00', time '21:00' from generate_series(1, 5) d;

  -- Saturday and Sunday, 10:00–16:00.
  insert into public.availability_rules (tutor_id, weekday, start_time, end_time)
  values (v_id, 6, time '10:00', time '16:00'),
         (v_id, 0, time '10:00', time '16:00');

  select count(*) into v_n from public.availability_rules where tutor_id = v_id;
  return v_n;
end;
$$;

revoke execute on function public.seed_default_availability(text) from public, anon, authenticated;

-- Grant lesson credits by hand (goodwill, a bank transfer, a free trial).
--   select public.grant_credits('student@example.com', 1, 'Free trial lesson');
create or replace function public.grant_credits(p_email text, p_amount integer, p_note text default null)
returns integer
language plpgsql security definer set search_path = public
as $$
declare
  v_id uuid;
begin
  select id into v_id from public.profiles where lower(email) = lower(p_email);
  if v_id is null then
    raise exception 'No profile found for %', p_email;
  end if;

  insert into public.credit_ledger (user_id, delta, reason, note)
  values (v_id, p_amount, 'manual', p_note);

  return public.credit_balance(v_id);
end;
$$;

revoke execute on function public.grant_credits(text, integer, text) from public, anon, authenticated;
