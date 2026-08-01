// ============================================================================
//  stripe-webhook
//
//  The only place money changes anything in our database. Stripe tells us what
//  actually happened; we reflect it. Nothing here trusts the browser.
//
//  Handles:
//    checkout.session.completed          → grant credits, record the payment
//    customer.subscription.created|updated → mirror the subscription row
//    customer.subscription.deleted       → mark it cancelled
//    invoice.paid                        → monthly renewal → top up credits
//    invoice.payment_failed              → mark past_due so the UI can warn
//    charge.refunded                     → mark the payment refunded
//
//  IMPORTANT — this function must be deployed WITHOUT JWT verification, because
//  Stripe calls it directly and has no Supabase session:
//
//    supabase functions deploy stripe-webhook --no-verify-jwt
//
//  Its authenticity comes from the Stripe signature check below, which is
//  strictly stronger than a JWT would be here.
//
//  Secrets required:
//    STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET (whsec_...),
//    SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
// ============================================================================

import Stripe from "https://esm.sh/stripe@17.7.0?target=denonext";
import { requireEnv } from "../_shared/http.ts";
import { adminClient } from "../_shared/supabase.ts";

const stripe = new Stripe(requireEnv("STRIPE_SECRET_KEY"), {
  apiVersion: "2025-01-27.acacia",
  httpClient: Stripe.createFetchHttpClient(),
});

// Deno's Web Crypto is async, so the async signature verifier is required.
const cryptoProvider = Stripe.createSubtleCryptoProvider();

Deno.serve(async (req) => {
  const signature = req.headers.get("stripe-signature");
  if (!signature) return new Response("Missing stripe-signature header", { status: 400 });

  const body = await req.text();

  let event: Stripe.Event;
  try {
    event = await stripe.webhooks.constructEventAsync(
      body,
      signature,
      requireEnv("STRIPE_WEBHOOK_SECRET"),
      undefined,
      cryptoProvider,
    );
  } catch (e) {
    console.error("Signature verification failed:", e instanceof Error ? e.message : e);
    return new Response("Invalid signature", { status: 400 });
  }

  const admin = adminClient();

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const userId = session.metadata?.supabase_user_id;
        const planId = session.metadata?.plan_id;
        if (!userId || !planId) break;

        await admin
          .from("payments")
          .update({
            status: "succeeded",
            stripe_payment_intent_id:
              typeof session.payment_intent === "string" ? session.payment_intent : null,
            amount_pence: session.amount_total ?? undefined,
          })
          .eq("stripe_checkout_id", session.id);

        // A one-off purchase grants its credits here. A subscription's first
        // grant arrives with invoice.paid, so it isn't double-counted.
        if (session.mode === "payment") {
          const { data: plan } = await admin.from("plans").select("credits_granted, name").eq("id", planId).maybeSingle();
          const { data: payment } = await admin
            .from("payments")
            .select("id")
            .eq("stripe_checkout_id", session.id)
            .maybeSingle();

          if (plan?.credits_granted) {
            const { error } = await admin.from("credit_ledger").insert({
              user_id: userId,
              delta: plan.credits_granted,
              reason: "credit_pack",
              payment_id: payment?.id ?? null,
              stripe_ref: session.id, // uniquely indexed — a retry can't double-grant
              note: plan.name,
            });
            if (error && !/duplicate key/i.test(error.message)) throw error;
            if (!error) {
              await notify(admin, userId, "Credits added", `${plan.credits_granted} lesson credit(s) are ready to use.`);
            }
          }
        }
        break;
      }

      case "customer.subscription.created":
      case "customer.subscription.updated": {
        const subscription = event.data.object as Stripe.Subscription;
        const userId = await resolveUserId(admin, subscription);
        if (!userId) break;

        await admin.from("subscriptions").upsert(
          {
            user_id: userId,
            plan_id: subscription.metadata?.plan_id ?? null,
            stripe_subscription_id: subscription.id,
            stripe_customer_id: String(subscription.customer),
            status: subscription.status,
            current_period_start: toIso(subscription.current_period_start),
            current_period_end: toIso(subscription.current_period_end),
            cancel_at_period_end: subscription.cancel_at_period_end,
          },
          { onConflict: "stripe_subscription_id" },
        );
        break;
      }

      case "customer.subscription.deleted": {
        const subscription = event.data.object as Stripe.Subscription;
        await admin
          .from("subscriptions")
          .update({ status: "canceled", cancelled_at: new Date().toISOString() })
          .eq("stripe_subscription_id", subscription.id);
        break;
      }

      case "invoice.paid": {
        const invoice = event.data.object as Stripe.Invoice;
        if (!invoice.subscription) break;

        const subscriptionId = String(invoice.subscription);
        const { data: sub } = await admin
          .from("subscriptions")
          .select("user_id, plan_id")
          .eq("stripe_subscription_id", subscriptionId)
          .maybeSingle();

        if (!sub?.user_id) break;

        const { data: plan } = await admin
          .from("plans")
          .select("credits_granted, name")
          .eq("id", sub.plan_id)
          .maybeSingle();

        await admin.from("payments").insert({
          user_id: sub.user_id,
          plan_id: sub.plan_id,
          kind: "subscription",
          amount_pence: invoice.amount_paid,
          currency: invoice.currency,
          status: "succeeded",
          description: `${plan?.name ?? "Subscription"} — monthly renewal`,
          receipt_url: invoice.hosted_invoice_url ?? null,
          stripe_invoice_id: invoice.id,
        });

        if (plan?.credits_granted) {
          // stripe_ref is uniquely indexed, so Stripe retrying this webhook
          // hits a duplicate-key error rather than granting credits twice.
          const { error } = await admin.from("credit_ledger").insert({
            user_id: sub.user_id,
            delta: plan.credits_granted,
            reason: "plan_renewal",
            stripe_ref: invoice.id,
            note: `${plan.name} — ${new Date().toLocaleDateString("en-GB", { month: "long", year: "numeric" })}`,
          });
          if (error && !/duplicate key/i.test(error.message)) throw error;
          if (error) break; // already granted for this invoice

          await notify(
            admin,
            sub.user_id,
            "Your credits have topped up",
            `${plan.credits_granted} lesson credits have been added to your balance.`,
            "/app/billing",
          );
        }
        break;
      }

      case "invoice.payment_failed": {
        const invoice = event.data.object as Stripe.Invoice;
        if (!invoice.subscription) break;

        const { data: sub } = await admin
          .from("subscriptions")
          .select("user_id")
          .eq("stripe_subscription_id", String(invoice.subscription))
          .maybeSingle();

        await admin
          .from("subscriptions")
          .update({ status: "past_due" })
          .eq("stripe_subscription_id", String(invoice.subscription));

        if (sub?.user_id) {
          await notify(
            admin,
            sub.user_id,
            "We couldn't take your payment",
            "Your card was declined. Update it in Billing to keep your sessions running.",
            "/app/billing",
          );
        }
        break;
      }

      case "charge.refunded": {
        const charge = event.data.object as Stripe.Charge;
        if (charge.payment_intent) {
          await admin
            .from("payments")
            .update({ status: "refunded" })
            .eq("stripe_payment_intent_id", String(charge.payment_intent));
        }
        break;
      }

      default:
        // Unhandled event types are acknowledged so Stripe stops retrying.
        break;
    }

    return new Response(JSON.stringify({ received: true }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (e) {
    // A non-2xx makes Stripe retry with backoff, which is what we want for a
    // transient database problem.
    console.error(`Failed handling ${event.type}:`, e);
    return new Response("Webhook handler failed", { status: 500 });
  }
});

const toIso = (seconds?: number | null) => (seconds ? new Date(seconds * 1000).toISOString() : null);

/** Find our user id from subscription metadata, falling back to the customer map. */
async function resolveUserId(admin: ReturnType<typeof adminClient>, subscription: Stripe.Subscription) {
  if (subscription.metadata?.supabase_user_id) return subscription.metadata.supabase_user_id;

  const { data } = await admin
    .from("stripe_customers")
    .select("user_id")
    .eq("stripe_customer_id", String(subscription.customer))
    .maybeSingle();

  return data?.user_id ?? null;
}

async function notify(
  admin: ReturnType<typeof adminClient>,
  userId: string,
  title: string,
  body: string,
  link = "/app/billing",
) {
  await admin.from("notifications").insert({ user_id: userId, kind: "payment", title, body, link });
}
