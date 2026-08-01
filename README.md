# Elevate

A tutoring platform: public marketing site, student and tutor dashboards, real
availability-based booking, a live video classroom with a shared whiteboard,
real-time messaging, and Stripe subscriptions with a lesson-credit system.

> **Deploying for the first time?** Follow **[DEPLOYMENT.md](./DEPLOYMENT.md)** —
> it's written click-by-click and assumes no prior experience.

---

## What's in here

| Area | Where | What it does |
|------|-------|--------------|
| Marketing site | `src/pages/marketing/` | Home, tutors, subjects, pricing, university, career, results, about, contact, FAQ, legal |
| Auth | `src/pages/auth/` | Sign up, sign in, Google OAuth, password reset, email confirmation |
| Student app | `src/pages/app/` | Overview, sessions, booking, messages, resources, billing, settings |
| Tutor app | `src/pages/app/` | Schedule, students, availability, earnings, session notes |
| Classroom | `src/pages/app/ClassroomPage.jsx` | Video call, screen share, whiteboard, in-call chat |
| Database | `supabase/migrations/` | Tables, Row-Level Security, booking and credit logic |
| Server code | `supabase/functions/` | Daily room creation, Stripe checkout/portal/webhook |

## Stack

- **React 18 + Vite 7** — single-page app, no server to run
- **Tailwind CSS 4** — design tokens live in `src/styles/index.css`
- **Supabase** — Postgres, auth, realtime, Edge Functions
- **Daily** — live video (call-object mode, so the UI is entirely ours)
- **Stripe** — subscriptions and one-off purchases
- **Vercel** — hosting

## Running locally

```bash
npm install
cp .env.example .env      # then paste in your two Supabase values
npm run dev               # http://localhost:5173
```

Other commands:

```bash
npm run build     # production build into dist/
npm run preview   # serve the production build locally
npm run lint      # ESLint
npm run format    # Prettier
```

The marketing site renders without any environment variables. Sign-in and the
dashboard need Supabase configured, and will say so plainly if it isn't.

## How the money works

Students buy **lesson credits**, either through a monthly plan or as a one-off.
One credit books one session. Cancelling more than 24 hours ahead returns the
credit automatically.

Every credit movement is an immutable row in `credit_ledger`, so a balance can
always be explained line by line — which matters the first time a parent asks
where their money went. Stripe is the source of truth for payments; the database
only ever reflects what Stripe confirms, and only the webhook can write it.

## Security model

The browser is untrusted. Three rules hold the whole thing together:

1. **Row-Level Security is the boundary.** Every table has policies. A student
   can only ever read their own bookings and messages — not because the UI hides
   them, but because Postgres refuses to return the rows.
2. **Secrets live server-side only.** The Daily API key and Stripe secret key
   exist solely as Supabase Edge Function secrets. The `VITE_` variables in the
   browser are safe to expose by design.
3. **Anything using the service-role key re-checks permissions by hand.** That
   key bypasses RLS, so `create-daily-room` verifies the caller's JWT and
   confirms they're on the booking before doing anything.

Two further protections worth knowing about:

- **Video rooms are private.** A public Daily room URL is a permanent open door;
  ours require a signed, per-user, short-lived meeting token.
- **Double-booking is impossible.** A Postgres exclusion constraint prevents two
  overlapping sessions for the same tutor. Application checks can race; the
  constraint cannot.

## Known advisory

`npm audit` reports one high-severity advisory in `react-router`
(GHSA-qwww-vcr4-c8h2, "RSC Mode CSRF Bypass"). It affects every published
version from 7.12 onwards and applies only to React Router's **React Server
Components mode with server actions**. This app is a pure client-side SPA — no
RSC, no server actions, no router-handled mutations — so the vulnerable code
path is never loaded. Downgrading to 7.11 would trade it for an unpatched
denial-of-service advisory, which is why the latest version is pinned instead.
Revisit when 8.3+ ships.

## Documentation

- **[DEPLOYMENT.md](./DEPLOYMENT.md)** — going live, step by step
- **[CLAUDE.md](./CLAUDE.md)** — architecture notes and conventions for
  developers (or AI agents) picking this up
