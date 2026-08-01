// ============================================================================
//  stripe-checkout
//
//  Creates a Stripe Checkout session for a plan.
//
//  The browser sends only a PLAN ID. The price is looked up server-side from
//  the `plans` table, so a tampered request can't buy the £208 plan for £1.
//
//  Secrets required:
//    STRIPE_SECRET_KEY           (sk_test_... / sk_live_...)
//    SUPABASE_URL                (auto)
//    SUPABASE_SERVICE_ROLE_KEY   (auto)
//
//  Deploy:  supabase functions deploy stripe-checkout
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

    const { planId, successUrl, cancelUrl } = await req.json().catch(() => ({}));
    if (!planId) throw new HttpError(400, "planId is required.");
    if (!successUrl || !cancelUrl) throw new HttpError(400, "successUrl and cancelUrl are required.");

    const { data: plan, error: planError } = await admin
      .from("plans")
      .select("*")
      .eq("id", planId)
      .eq("is_active", true)
      .maybeSingle();

    if (planError) throw new HttpError(500, planError.message);
    if (!plan) throw new HttpError(404, "That plan isn't available.");
    if (!plan.stripe_price_id) {
      throw new HttpError(
        503,
        "This plan isn't connected to Stripe yet. Create the Price in your Stripe dashboard and put its ID in the plans table (see DEPLOYMENT.md).",
      );
    }

    const stripe = new Stripe(requireEnv("STRIPE_SECRET_KEY"), {
      apiVersion: "2025-01-27.acacia",
      httpClient: Stripe.createFetchHttpClient(),
    });

    // One Stripe customer per user, created on first purchase and reused after.
    const { data: existing } = await admin
      .from("stripe_customers")
      .select("stripe_customer_id")
      .eq("user_id", user.id)
      .maybeSingle();

    let customerId = existing?.stripe_customer_id;

    if (!customerId) {
      const { data: profile } = await admin
        .from("profiles")
        .select("full_name, email")
        .eq("id", user.id)
        .maybeSingle();

      const customer = await stripe.customers.create({
        email: profile?.email || user.email,
        name: profile?.full_name || undefined,
        metadata: { supabase_user_id: user.id },
      });
      customerId = customer.id;

      await admin.from("stripe_customers").upsert({ user_id: user.id, stripe_customer_id: customerId });
    }

    const isSubscription = plan.interval === "month";

    const session = await stripe.checkout.sessions.create({
      mode: isSubscription ? "subscription" : "payment",
      customer: customerId,
      line_items: [{ price: plan.stripe_price_id, quantity: 1 }],
      success_url: `${successUrl}${successUrl.includes("?") ? "&" : "?"}session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: cancelUrl,
      allow_promotion_codes: true,
      billing_address_collection: "auto",
      // Metadata is what the webhook reads to work out who paid for what.
      metadata: { supabase_user_id: user.id, plan_id: plan.id },
      ...(isSubscription
        ? { subscription_data: { metadata: { supabase_user_id: user.id, plan_id: plan.id } } }
        : { payment_intent_data: { metadata: { supabase_user_id: user.id, plan_id: plan.id } } }),
    });

    // Record the intent now so an abandoned checkout is still visible to us.
    await admin.from("payments").insert({
      user_id: user.id,
      plan_id: plan.id,
      kind: isSubscription ? "subscription" : "credit_pack",
      amount_pence: plan.price_pence,
      currency: plan.currency || "gbp",
      status: "pending",
      description: `${plan.name} — ${plan.credits_granted} lesson credit${plan.credits_granted === 1 ? "" : "s"}`,
      stripe_checkout_id: session.id,
    });

    return json(req, { url: session.url, sessionId: session.id });
  } catch (e) {
    const status = e instanceof HttpError ? e.status : 500;
    if (status >= 500) console.error("stripe-checkout:", e);
    return json(
      req,
      { error: e instanceof HttpError ? e.message : "Couldn't start checkout. Please try again." },
      status,
    );
  }
});
