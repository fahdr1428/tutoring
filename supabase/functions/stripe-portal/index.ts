// ============================================================================
//  stripe-portal
//
//  Opens Stripe's hosted billing portal so a student can change their card,
//  download invoices or cancel their plan. Doing this through Stripe rather
//  than building our own screens means card data never touches our servers and
//  cancellation always works, even if our UI has a bug.
//
//  Secrets required: STRIPE_SECRET_KEY, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
//  Deploy: supabase functions deploy stripe-portal
// ============================================================================

import Stripe from "https://esm.sh/stripe@17.7.0?target=denonext";
import { json, preflight, requireEnv } from "../_shared/http.ts";
import { adminClient, requireUser, HttpError } from "../_shared/supabase.ts";

Deno.serve(async (req) => {
  const pre = preflight(req);
  if (pre) return pre;

  try {
    const admin = adminClient();
    const user = await requireUser(req, admin);

    const { returnUrl } = await req.json().catch(() => ({}));
    if (!returnUrl) throw new HttpError(400, "returnUrl is required.");

    const { data: customer } = await admin
      .from("stripe_customers")
      .select("stripe_customer_id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (!customer?.stripe_customer_id) {
      throw new HttpError(404, "You haven't made a payment yet, so there's nothing to manage.");
    }

    const stripe = new Stripe(requireEnv("STRIPE_SECRET_KEY"), {
      apiVersion: "2025-01-27.acacia",
      httpClient: Stripe.createFetchHttpClient(),
    });

    const session = await stripe.billingPortal.sessions.create({
      customer: customer.stripe_customer_id,
      return_url: returnUrl,
    });

    return json(req, { url: session.url });
  } catch (e) {
    const status = e instanceof HttpError ? e.status : 500;
    if (status >= 500) console.error("stripe-portal:", e);
    return json(
      req,
      { error: e instanceof HttpError ? e.message : "Couldn't open the billing portal." },
      status,
    );
  }
});
