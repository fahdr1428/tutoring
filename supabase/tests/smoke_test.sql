\set ON_ERROR_STOP on
\pset pager off

-- Grant the API roles the same table access Supabase gives them, so RLS is
-- what decides visibility rather than raw privileges.
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant select on all tables in schema public to anon;

-- --- three users -----------------------------------------------------------
insert into auth.users (id, email, raw_user_meta_data) values
  ('11111111-1111-1111-1111-111111111111','tutor@example.com','{"full_name":"Fahd Tutor"}'),
  ('22222222-2222-2222-2222-222222222222','student@example.com','{"full_name":"Alex Student"}'),
  ('33333333-3333-3333-3333-333333333333','other@example.com','{"full_name":"Sam Other"}');

\echo '--- profiles auto-created by trigger:'
select count(*) as profiles from public.profiles;

select public.promote_to_tutor('tutor@example.com','fahd','Lead Tutor') as tutor_id;
select public.seed_default_availability('tutor@example.com') as availability_rules;
select public.grant_credits('student@example.com', 2, 'test') as balance_after_grant;

-- --- slot generation -------------------------------------------------------
\echo '--- free slots in the next 7 days:'
select count(*) as slots from public.get_available_slots(
  '11111111-1111-1111-1111-111111111111', current_date, current_date + 7, 60);

select slot_start from public.get_available_slots(
  '11111111-1111-1111-1111-111111111111', current_date + 2, current_date + 4, 60)
order by slot_start limit 1 \gset

\echo '--- chosen slot:'
select :'slot_start' as chosen;

-- --- book as the student ---------------------------------------------------
set role authenticated;
set app.uid = '22222222-2222-2222-2222-222222222222';

\echo '--- book_session:'
select (public.book_session(
  '11111111-1111-1111-1111-111111111111',
  :'slot_start'::timestamptz,
  'A-Level Maths', 'A-Level', 'Calculus', 60)).status as booking_status;

\echo '--- balance after booking (expect 1):'
select public.credit_balance() as balance;

\echo '--- student sees their booking (expect 1):'
select count(*) as visible_bookings from public.bookings;

-- --- double-booking must fail ---------------------------------------------
set app.uid = '33333333-3333-3333-3333-333333333333';
\echo '--- second student books the SAME slot (expect an error):'
\set ON_ERROR_STOP off
select (public.book_session(
  '11111111-1111-1111-1111-111111111111',
  :'slot_start'::timestamptz,
  'Physics', 'A-Level', null, 60)).id as should_not_appear;
\set ON_ERROR_STOP on

\echo '--- RLS: other student sees nobody else''s bookings (expect 0):'
select count(*) as visible_to_other from public.bookings;
\echo '--- RLS: other student cannot read the student profile (expect 0):'
select count(*) as visible_profiles from public.profiles where email = 'student@example.com';
\echo '--- RLS: but CAN read the public tutor profile (expect 1):'
select count(*) as visible_tutor from public.profiles where email = 'tutor@example.com';

-- --- cancellation refunds the credit --------------------------------------
set app.uid = '22222222-2222-2222-2222-222222222222';
\echo '--- cancel, then balance (expect 2 back):'
select (public.cancel_booking((select id from public.bookings limit 1), 'test')).status as cancelled;
select public.credit_balance() as balance_after_cancel;

-- --- slot is free again ----------------------------------------------------
reset role;
\echo '--- cancelled slot returns to availability (expect 1):'
select count(*) as slot_free_again from public.get_available_slots(
  '11111111-1111-1111-1111-111111111111', current_date + 2, current_date + 4, 60) s
where s.slot_start = :'slot_start'::timestamptz;

-- --- messaging -------------------------------------------------------------
set role authenticated;
set app.uid = '22222222-2222-2222-2222-222222222222';
\echo '--- conversation + message:'
select public.get_or_create_conversation(
  '22222222-2222-2222-2222-222222222222','11111111-1111-1111-1111-111111111111') as conversation_id \gset
insert into public.messages (conversation_id, sender_id, body)
values (:'conversation_id','22222222-2222-2222-2222-222222222222','Hello, can we cover integration?');

select last_message_preview from public.conversations where id = :'conversation_id';

set app.uid = '11111111-1111-1111-1111-111111111111';
\echo '--- tutor unread count (expect 1):'
select unread from public.my_unread_counts() where conversation_id = :'conversation_id';
select public.mark_conversation_read(:'conversation_id');
\echo '--- after marking read (expect 0):'
select unread from public.my_unread_counts() where conversation_id = :'conversation_id';

set app.uid = '33333333-3333-3333-3333-333333333333';
\echo '--- RLS: outsider cannot read that thread (expect 0):'
select count(*) as visible_messages from public.messages;

-- --- plans are world readable ---------------------------------------------
reset role; set role anon;
\echo '--- anon can read the pricing table (expect 4):'
select count(*) as plans from public.plans;
reset role;
