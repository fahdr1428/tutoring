# Schema smoke test

Runs every migration against a throwaway Postgres and then exercises the parts
of the system that are enforced *in the database* rather than in the app:

- profile auto-creation on sign-up
- tutor promotion and availability seeding
- slot generation (`get_available_slots`)
- booking with a credit (`book_session`)
- **double-booking prevention** — a second student taking the same slot
- **Row-Level Security** — an unrelated student sees none of it
- cancellation refunding the credit and freeing the slot
- messaging: conversation preview, unread counts, thread privacy
- the pricing table being readable by `anon`

Run it after changing anything in `supabase/migrations/`.

## Running it

Needs `postgresql` client and server binaries locally (v15+).

```bash
# 1. Start a scratch database
initdb -D /tmp/pgtest -U postgres --auth=trust
pg_ctl -D /tmp/pgtest -o "-p 55432 -k /tmp" -l /tmp/pgtest/log start

# 2. Create the database and the Supabase stand-ins
psql -h /tmp -p 55432 -U postgres -c "create database elevate"
psql -h /tmp -p 55432 -U postgres -d elevate \
  -c "create extension if not exists pgcrypto" \
  -f supabase/tests/local_shim.sql

# 3. Apply the migrations in order
for f in supabase/migrations/*.sql; do
  psql -h /tmp -p 55432 -U postgres -d elevate -v ON_ERROR_STOP=1 -q -f "$f" || break
done

# 4. Run the test
psql -h /tmp -p 55432 -U postgres -d elevate -f supabase/tests/smoke_test.sql

# 5. Tidy up
pg_ctl -D /tmp/pgtest stop && rm -rf /tmp/pgtest
```

Each check prints what it expects, e.g. `--- balance after booking (expect 1):`.
Compare the printed value. The double-booking check is *supposed* to print an
`ERROR: That slot has just been taken` — that's the constraint doing its job.

## About `local_shim.sql`

Supabase provides the `auth` schema, the `auth.uid()` function and the
`anon` / `authenticated` / `service_role` roles. A bare Postgres doesn't, so
the shim creates minimal versions. `auth.uid()` here reads a session setting,
which is how the test switches identity:

```sql
set role authenticated;
set app.uid = '22222222-2222-2222-2222-222222222222';
```

The shim is **for local testing only** — never run it against a real Supabase
project.
