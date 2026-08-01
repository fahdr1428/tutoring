# Going live — step by step

This guide assumes **no technical background**. Follow it in order. Where you
need to run a command, it's given exactly; copy and paste it.

Set aside about 90 minutes for the first run. You can stop after step 7 and have
a fully working site — steps 8 onwards add card payments.

**Before you start you'll need:** the project code, a laptop, and accounts (all
free to open) with [Supabase](https://supabase.com), [Daily](https://daily.co),
[Vercel](https://vercel.com), [GitHub](https://github.com) and, for payments,
[Stripe](https://stripe.com).

---

## Step 1 — Install the tools

Open **Terminal** (Mac: press ⌘ + Space, type "Terminal", press Enter).

Check whether Node is installed:

```bash
node -v
```

If you see a number like `v22.x.x`, you're set. If you see "command not found",
download the **LTS** version from [nodejs.org](https://nodejs.org), install it,
then close and reopen Terminal and try again.

Now install the Supabase command-line tool:

```bash
npm install -g supabase
```

---

## Step 2 — Get the code running on your laptop

In Terminal, move into the project folder and install its dependencies:

```bash
cd path/to/elevate      # replace with the actual folder
npm install
```

This takes a minute or two and prints a lot of text. That's normal.

---

## Step 3 — Connect the database

### 3a. Find your Supabase keys

1. Go to [supabase.com/dashboard](https://supabase.com/dashboard) and open your
   project (ref `fnksyjizxwaxsgswvujq` if you're using the existing one).
2. In the left sidebar click the **gear icon** (Project Settings).
3. Click **Data API**. Copy the **Project URL** — it looks like
   `https://abcdefgh.supabase.co`.
4. Click **API Keys** in the same settings menu. Copy the **publishable** key
   (it starts with `sb_publishable_`). This one is safe to put in the website —
   the database's own security rules are what protect your data.

### 3b. Put them in the project

In Terminal:

```bash
cp .env.example .env
open .env          # on Windows: notepad .env
```

Replace the two placeholder values with what you copied, save, and close.

### 3c. Check it works

```bash
npm run dev
```

Open <http://localhost:5173>. You should see the Elevate home page. Press
**Ctrl + C** in Terminal to stop the server when you're done looking.

---

## Step 4 — Set up the database tables

The `supabase/migrations/` folder contains six SQL files. They must be run **in
number order**: 0001, then 0002, and so on.

1. In the Supabase dashboard, click **SQL Editor** in the left sidebar.
2. Click **New query**.
3. Open `supabase/migrations/0001_foundation.sql` in a text editor, select all
   the text, copy it.
4. Paste it into the SQL editor and click **Run**.
5. You should see "Success. No rows returned."
6. Repeat for `0002_scheduling.sql`, `0003_messaging.sql`, `0004_billing.sql`,
   `0005_engagement.sql`, and `0006_seed.sql`.

**If you see an error:**

- *"already exists"* or *"already a member of publication"* — harmless, the
  files are written to be safe to re-run. Carry on.
- *"Could not add bookings_no_double_booking"* — you have overlapping bookings
  from before. Fix the clashes, then re-run just that block.
- Anything else — stop and note the exact message before continuing.

---

## Step 5 — Turn on email sign-in

1. Supabase dashboard → **Authentication** → **Sign In / Providers**.
2. Make sure **Email** is enabled.
3. Turn **Confirm email** ON. (While testing you may prefer it off so you can
   sign up quickly — but turn it back on before real students use the site.)

**Google sign-in (optional, can be done later):** enable **Google** on the same
page and follow Supabase's linked instructions to create Google OAuth
credentials. The site works fine without it.

---

## Step 6 — Make yourself a tutor

Students sign themselves up. Tutors are promoted by you, deliberately — nobody
can make themselves a tutor through the website.

1. Go to your site and **sign up normally** with the email you'll use as a
   tutor. Get Madusan to do the same.
2. In the Supabase **SQL Editor**, run this — replacing the emails:

```sql
select public.promote_to_tutor('fahd@example.com',    'fahd',    'Founder & Lead Tutor');
select public.promote_to_tutor('madusan@example.com', 'madusan', 'Specialist Tutor');
```

3. Give each tutor a starting timetable (weekday evenings and weekend mornings):

```sql
select public.seed_default_availability('fahd@example.com');
select public.seed_default_availability('madusan@example.com');
```

You can change these hours any time from **Availability** in the tutor
dashboard — no SQL needed.

4. Optionally give a student a free trial lesson:

```sql
select public.grant_credits('student@example.com', 1, 'Free trial lesson');
```

---

## Step 7 — Turn on video lessons

### 7a. Get your Daily key

1. Go to [dashboard.daily.co](https://dashboard.daily.co) → **Developers**.
2. Copy your **API key**.

### 7b. Give it to Supabase (never put it in the website)

In Terminal, from the project folder:

```bash
supabase login
supabase link --project-ref YOUR-PROJECT-REF
supabase secrets set DAILY_API_KEY=paste-your-daily-key-here
```

Your project ref is in the Supabase dashboard URL, e.g.
`supabase.com/dashboard/project/fnksyjizxwaxsgswvujq` → ref is
`fnksyjizxwaxsgswvujq`.

### 7c. Deploy the classroom function

```bash
supabase functions deploy create-daily-room
```

### 7d. Test it

Book a session for a few minutes from now, then click **Join classroom**. You
should see a camera check screen, then the call.

> **Upgrading from the old version?** The old code created *public* rooms. Clear
> them out once so new private rooms are created:
> ```sql
> update public.bookings set daily_room_url = null, daily_room_name = null;
> ```

---

## Step 8 — Put the site on the internet

1. Push the code to GitHub (if it isn't there already).
2. Go to [vercel.com/new](https://vercel.com/new) and sign in with GitHub.
3. Click **Import** next to your repository.
4. Vercel detects Vite automatically — don't change the build settings.
5. Expand **Environment Variables** and add the same two values from your
   `.env` file:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
6. Click **Deploy** and wait a couple of minutes.

You'll get a URL like `https://elevate-abc123.vercel.app`.

### 8a. Tell Supabase about the new address

**This step is essential** — without it, confirmation and password-reset emails
will send people to the wrong place.

1. Supabase dashboard → **Authentication** → **URL Configuration**.
2. **Site URL**: your Vercel address.
3. **Redirect URLs**: add all of these, one per line:
   ```
   https://your-site.vercel.app/**
   http://localhost:5173/**
   ```
4. Save.

### 8b. Lock down which sites can call your functions

```bash
supabase secrets set ALLOWED_ORIGINS="https://your-site.vercel.app,http://localhost:5173"
```

Then redeploy the functions so they pick it up:

```bash
supabase functions deploy create-daily-room
```

---

## Step 9 — Take card payments (Stripe)

Skip this if you're taking payment by bank transfer for now. You can grant
credits manually with `grant_credits` (step 6) in the meantime.

### 9a. Create the products

1. Go to [dashboard.stripe.com](https://dashboard.stripe.com). Leave **Test
   mode** ON while setting up.
2. Go to **Product catalogue** → **Add product**. Create one product per plan:

| Product name | Price | Billing |
|---|---|---|
| Elevate Starter | £108.00 | Recurring, monthly |
| Elevate Growth | £208.00 | Recurring, monthly |
| Elevate Elite | £294.00 | Recurring, monthly |
| Elevate Single Lesson | £32.00 | One time |

3. After saving each one, click into its price and copy the **Price ID** (it
   starts with `price_`).

### 9b. Tell Elevate about them

In the Supabase **SQL Editor**, run this with your four real IDs pasted in:

```sql
update public.plans set stripe_price_id = 'price_XXXXXXXX' where id = 'starter';
update public.plans set stripe_price_id = 'price_XXXXXXXX' where id = 'growth';
update public.plans set stripe_price_id = 'price_XXXXXXXX' where id = 'elite';
update public.plans set stripe_price_id = 'price_XXXXXXXX' where id = 'payg';
```

> If a plan has no Price ID, its Choose button will explain that it isn't
> connected yet rather than failing confusingly.

### 9c. Add your Stripe key

Stripe dashboard → **Developers** → **API keys** → copy the **Secret key**
(`sk_test_...` while testing).

```bash
supabase secrets set STRIPE_SECRET_KEY=sk_test_your_key_here
```

### 9d. Deploy the payment functions

```bash
supabase functions deploy stripe-checkout
supabase functions deploy stripe-portal
supabase functions deploy stripe-webhook --no-verify-jwt
```

> The `--no-verify-jwt` on the last one is **required and deliberate**. Stripe
> calls that function directly and has no Supabase login. It's protected by a
> cryptographic signature check instead, which is stronger.

### 9e. Connect the webhook

This is what actually gives students their credits after they pay.

1. Stripe dashboard → **Developers** → **Webhooks** → **Add endpoint**.
2. **Endpoint URL**:
   `https://YOUR-PROJECT-REF.supabase.co/functions/v1/stripe-webhook`
3. Under **Select events**, add these six:
   - `checkout.session.completed`
   - `customer.subscription.created`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
   - `invoice.paid`
   - `invoice.payment_failed`
4. Save, then copy the **Signing secret** (starts with `whsec_`).

```bash
supabase secrets set STRIPE_WEBHOOK_SECRET=whsec_your_secret_here
supabase functions deploy stripe-webhook --no-verify-jwt
```

### 9f. Test with a fake card

On your site, choose a plan and pay with Stripe's test card:

- Card number: `4242 4242 4242 4242`
- Expiry: any future date · CVC: any 3 digits · Postcode: any

Within a few seconds your credit balance should go up. If it doesn't, check
Stripe → Webhooks → your endpoint for failed deliveries.

### 9g. Go live

When you're ready for real money: switch off Test mode in Stripe, recreate the
products, create a **live** webhook endpoint, and set the live values:

```bash
supabase secrets set STRIPE_SECRET_KEY=sk_live_...
supabase secrets set STRIPE_WEBHOOK_SECRET=whsec_live_...
supabase functions deploy stripe-webhook --no-verify-jwt
```

Then update the four `stripe_price_id` values to the live Price IDs.

---

## Step 10 — Use your own domain

1. Buy a domain (Namecheap, Cloudflare, GoDaddy).
2. Vercel → your project → **Settings** → **Domains** → **Add**, then follow
   Vercel's DNS instructions.
3. **Go back to step 8a and 8b** and update Supabase's Site URL, the redirect
   URLs, and `ALLOWED_ORIGINS` to the new domain. This is the single most
   commonly forgotten step, and it breaks sign-in emails if you skip it.

---

## Before real students use it

- [ ] Email confirmation is **on** (step 5)
- [ ] Supabase → Authentication → **Email Templates** customised so emails say
      Elevate, not "Supabase"
- [ ] Both tutors promoted with real availability set (step 6)
- [ ] You've booked and completed one test session end to end
- [ ] You've paid with a real card once, in live mode, and refunded yourself
- [ ] `ALLOWED_ORIGINS` matches your real domain
- [ ] Terms and privacy pages reviewed by a solicitor — the drafts in
      `src/pages/marketing/Legal.jsx` describe how the product actually works
      but are **not legal advice**, and you're taking money from under-18s
- [ ] Supabase → Database → **Backups** — check the schedule suits you

---

## When something goes wrong

**"Missing Supabase env vars" / the dashboard won't load**
The two `VITE_` variables aren't set. Locally: check `.env`. On Vercel:
Settings → Environment Variables, then **redeploy** — Vercel only picks up new
variables on a fresh build.

**Confirmation emails link to localhost**
Step 8a wasn't done, or was done before the domain changed.

**"The classroom opens ten minutes before the start"**
Working as intended. The time gate is enforced on the server as well as in the
interface, so it can't be bypassed by editing the page.

**Video won't start / "couldn't authorise you for this room"**
Check the Daily key is set (`supabase secrets list` should show
`DAILY_API_KEY`) and that Daily has a payment method on file — it's required
even on the free tier.

**Someone paid but has no credits**
Stripe → Webhooks → your endpoint → look at recent deliveries. A red entry
shows the error. You can safely resend it once the cause is fixed; the credit
grant is written to be idempotent, so a resend won't double-credit anyone.

**A student says a slot was free but booking failed**
Someone took it in between. The database refuses overlapping bookings by design;
the app will tell them to pick another time.

**Seeing logs**
```bash
supabase functions logs create-daily-room
supabase functions logs stripe-webhook
```

---

## Routine jobs

**Change prices** — Supabase SQL Editor:
```sql
update public.plans set price_pence = 11500 where id = 'starter';
```
Then update the matching price in Stripe (existing subscribers keep the old
price until they resubscribe).

**Give someone free credits:**
```sql
select public.grant_credits('student@example.com', 2, 'Goodwill — rescheduled twice');
```

**Add a tutor:** they sign up, then run `promote_to_tutor` (step 6).

**Update the site copy:** most marketing text lives in `src/lib/content.js`.
