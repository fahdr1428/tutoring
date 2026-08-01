import { supabase } from "../supabase";

/** Pricing table. Readable by anyone — the public pricing page renders from it. */
export async function listPlans() {
  const { data, error } = await supabase
    .from("plans")
    .select("*")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });
  if (error) throw error;
  return data || [];
}

export async function getMySubscription() {
  const { data, error } = await supabase
    .from("subscriptions")
    .select("*, plan:plans(*)")
    .in("status", ["trialing", "active", "past_due"])
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function getCreditBalance() {
  const { data, error } = await supabase.rpc("credit_balance");
  if (error) throw error;
  return data ?? 0;
}

/** The credit statement — every grant and spend, newest first. */
export async function listCreditHistory({ limit = 50 } = {}) {
  const { data, error } = await supabase
    .from("credit_ledger")
    .select("*, booking:bookings(id, subject, starts_at)")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data || [];
}

export async function listPayments({ limit = 24 } = {}) {
  const { data, error } = await supabase
    .from("payments")
    .select("*, plan:plans(name)")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data || [];
}

/**
 * Start Stripe Checkout. The Edge Function owns the secret key and decides the
 * real price from the `plans` table — the browser only names a plan, so a
 * tampered request can't buy a £208 plan for £1.
 */
export async function startCheckout({ planId, successPath = "/app/billing?checkout=success", cancelPath = "/pricing" }) {
  const { data, error } = await supabase.functions.invoke("stripe-checkout", {
    body: {
      planId,
      successUrl: `${window.location.origin}${successPath}`,
      cancelUrl: `${window.location.origin}${cancelPath}`,
    },
  });
  if (error) throw new Error(await readFunctionError(error, "Could not start checkout."));
  if (!data?.url) throw new Error(data?.error || "Checkout did not return a payment link.");
  window.location.href = data.url;
}

/** Opens Stripe's own billing portal for card changes and cancellations. */
export async function openBillingPortal(returnPath = "/app/billing") {
  const { data, error } = await supabase.functions.invoke("stripe-portal", {
    body: { returnUrl: `${window.location.origin}${returnPath}` },
  });
  if (error) throw new Error(await readFunctionError(error, "Could not open the billing portal."));
  if (!data?.url) throw new Error(data?.error || "No billing portal link returned.");
  window.location.href = data.url;
}

/**
 * supabase-js wraps a non-2xx Edge Function response in a FunctionsHttpError
 * whose message is just "Edge Function returned a non-2xx status code". The
 * useful detail is in the response body, so dig it out.
 */
export async function readFunctionError(error, fallback) {
  try {
    const body = await error?.context?.json?.();
    if (body?.error) return body.error;
  } catch {
    /* response wasn't JSON — fall through */
  }
  return error?.message && !/non-2xx/i.test(error.message) ? error.message : fallback;
}
