# Elevate — developer context

Read this before changing anything. It explains not just what exists but *why*
several things are the way they are, so you don't undo a deliberate decision.

## What this is

An online tutoring platform for two founder-tutors (Fahd and Madusan) and their
students. Booking, live video lessons, messaging, session notes and
subscriptions — all in one product, so nobody has to juggle WhatsApp, a
spreadsheet and a Zoom link.

The owner (Fahd) is a **non-technical founder**. When something needs him to act
outside the code — a dashboard click, a terminal command — spell it out
step by step, as `DEPLOYMENT.md` does. Inside the code, use your judgement.

---

## Stack

React 18 + Vite 7 · Tailwind CSS 4 · React Router 7 · Supabase (Postgres, auth,
realtime, Edge Functions) · Daily (video) · Stripe (payments) · Vercel (hosting).

There is **no application server**. The SPA talks to Supabase directly; anything
requiring a secret runs in an Edge Function.

```
Browser (React SPA)
  │  supabase-js, authenticated as the signed-in user
  ▼
Supabase ── Postgres + Row-Level Security
  │           tables: profiles, tutor_profiles, availability_*, bookings,
  │           session_notes, conversations, messages, conversation_reads,
  │           plans, subscriptions, payments, credit_ledger, stripe_customers,
  │           reviews, resources, notifications
  │
  ├── supabase.functions.invoke("create-daily-room")  → private room + meeting token
  ├── supabase.functions.invoke("stripe-checkout")    → Stripe Checkout URL
  └── supabase.functions.invoke("stripe-portal")      → Stripe billing portal
                                        ▲
              Stripe → stripe-webhook ──┘  (the only writer of money state)
```

---

## Non-negotiable principles

1. **The browser is untrusted.** RLS in the database is the security boundary,
   not the UI. When you add a table, add its policies in the same migration.
2. **A service-role client must re-check permissions by hand.** It bypasses RLS
   entirely. See `create-daily-room`: it validates the JWT, then confirms the
   caller is on the booking, then checks the time window.
3. **No secrets in the client.** Only `VITE_SUPABASE_URL` and
   `VITE_SUPABASE_ANON_KEY` reach the browser, and both are safe by design.
4. **Money is decided server-side.** Checkout takes a *plan id*, never a price.
   The Edge Function reads the real price from the `plans` table.
5. **Prices are integers in pence.** Never floats, anywhere.
6. **Times are `timestamptz`.** Never a date plus a text time — that was the old
   schema and it made timezones and conflict detection impossible.

---

## Layout

```
src/
  main.jsx                  Providers: Router → Auth → Toast → App
  App.jsx                   All routes; RequireAuth / RequireTutor guards
  styles/index.css          Design tokens (@theme) + component utilities
  lib/
    supabase.js             Client + friendlyError() message mapping
    auth.jsx                Session, profile, every auth action
    format.js               Money, dates, joinWindow(), timezone helpers
    content.js              Marketing copy, subject catalogue, fallback data
    cn.js                   Class-name joiner
    api/                    All database access, grouped by domain
  hooks/
    useAsync.js             Fetch + loading/error, race-safe
    useAppData.jsx          Credits, subscription, unread counts, notifications
    useDailyCall.js         Daily call-object lifecycle
    usePageMeta.js          Per-route title / description / canonical
  components/
    ui/                     Design system primitives (Button, Card, Modal, …)
    marketing/  auth/  app/  chat/  classroom/
  pages/
    marketing/  auth/  app/
supabase/
  migrations/               0001 → 0006, run in order
  functions/                Deno Edge Functions + _shared helpers
```

---

## Decisions worth knowing about

**Availability is computed in the database.** `get_available_slots()` in
`0002_scheduling.sql` generates free slots from weekly rules, minus exceptions,
minus existing bookings, honouring the tutor's timezone, minimum notice and
buffer. Doing it client-side would mean shipping every tutor's calendar to the
browser and trusting arithmetic done there.

**Booking is one transaction.** `book_session()` re-checks the slot, spends a
credit and inserts the row atomically. Beneath that, an exclusion constraint
(`bookings_no_double_booking`) makes overlapping sessions physically impossible.
Application checks can race; the constraint cannot.

**Credits are a ledger, not a counter.** `credit_ledger` is append-only;
`credit_balance()` sums it. A balance can always be explained line by line,
which matters the first time a parent asks where their money went.

**Chat uses two realtime mechanisms.** Durable messages go through
`postgres_changes`; typing indicators and presence go through `broadcast` and
never touch the database. Read state is one watermark row per person per
conversation (`conversation_reads`), not a boolean per message — that makes
unread counts a single indexed query.

**The classroom uses Daily's call object, not the prebuilt iframe.** More work,
but the entire UI is ours: our controls, our layout, our chat, our whiteboard.
Rooms are **private** and entered with a per-user meeting token that expires 30
minutes after the lesson. A public room URL is a permanent open door into a
lesson with a child.

**The whiteboard broadcasts, it doesn't persist.** A lesson generates thousands
of points and none are worth storing. Late joiners send a `sync-request` and the
first peer with strokes replays them.

**Fallback content exists on purpose.** `FALLBACK_TUTORS` and `FALLBACK_PLANS`
in `content.js` keep the marketing site useful when the database is slow or
unreachable. Checkout always reads the real row, so a stale fallback price can
never be charged.

---

## Conventions

- **Styling:** Tailwind utilities composing tokens from `styles/index.css`.
  Never hard-code a hex — add a token. (The pre-rewrite codebase used inline
  style objects; that was replaced deliberately, don't reintroduce it.)
- **Components:** function components, named exports for primitives, default
  export for pages.
- **Data access:** always through `lib/api/*`. Components don't call
  `supabase.from()` directly.
- **Errors:** wrap user-facing failures in `friendlyError()`. A student should
  never see "new row violates row-level security policy".
- **Comments:** explain *why*, not *what*. Assume the reader can read code.
- **Money:** integers in pence, formatted with `money()`.
- **New tables:** migration includes the table, its indexes, its RLS policies
  and realtime registration if the UI needs live updates.

---

## Common tasks

**Add a dashboard page:** create it in `pages/app/`, lazy-import it in
`App.jsx`, add a route inside `<AppLayout>`, add a nav entry in
`components/app/AppLayout.jsx` (`STUDENT_NAV` or `TUTOR_NAV`).

**Change prices:** edit `0006_seed.sql` *and* `FALLBACK_PLANS` in `content.js`
(they're documented as needing to stay in sync), then update Stripe.

**Add a subject:** `SUBJECTS` in `lib/content.js`.

**Add an Edge Function:** copy the shape of `stripe-portal` — `preflight()`,
`adminClient()`, `requireUser()`, `HttpError` for anything the user should see,
`console.error` for anything they shouldn't.

---

## Testing

`supabase/tests/` holds a schema smoke test that runs every migration against a
throwaway Postgres and then exercises what the *database* guarantees — booking
with a credit, double-booking prevention, RLS isolation, cancellation refunds,
unread counts. Run it after touching anything in `supabase/migrations/`; see
`supabase/tests/README.md` for the commands.

There are no front-end unit tests yet. If you add them, Vitest plus React
Testing Library is the natural fit for this stack.

## State of play

Working and verified: build, lint, all public routes render, responsive down to
390px with no horizontal overflow, and the full schema smoke test passes
(migrations apply cleanly; booking, credits, double-booking prevention, RLS
isolation, cancellation refunds and messaging all behave as intended).

Needs the owner's accounts to verify end to end: video (Daily key), payments
(Stripe keys + webhook), Google OAuth. `DEPLOYMENT.md` covers each.

Not built yet, in rough priority order:

1. **Transactional email** — reminders before sessions, session summaries to
   guardians. `notifications` rows exist; nothing sends email. Add Resend via an
   Edge Function plus a scheduled job.
2. **File attachments in chat** — the `messages` table already has
   `attachment_url`/`attachment_name`; needs a Supabase Storage bucket and UI.
3. **Admin view** — the `admin` role and its policies exist; there's no UI.
4. **Rescheduling** — currently cancel and rebook.
5. **Group sessions** — the schema assumes one student per booking.

## Known advisory

`npm audit` flags GHSA-qwww-vcr4-c8h2 in `react-router` (all versions ≥7.12).
It applies only to RSC mode with server actions; this is a client-only SPA, so
the path is never loaded. 7.11 would swap it for an unpatched DoS advisory.
Revisit when 8.3+ ships. Don't "fix" it with `npm audit fix --force` — that
downgrades the router and breaks nothing visibly while making things worse.
