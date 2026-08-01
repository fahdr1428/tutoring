import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Check, Ticket, ExternalLink, Receipt, ArrowUpRight, ArrowDownRight, CreditCard } from "lucide-react";
import {
  Button,
  Card,
  Badge,
  Alert,
  Tabs,
  Skeleton,
  EmptyState,
  SectionHeading,
  useToast,
} from "../../components/ui";
import { PageHeader, StatTile } from "../../components/app/shared";
import { useAsync } from "../../hooks/useAsync";
import { useAppData } from "../../hooks/useAppData";
import { listPlans, listCreditHistory, listPayments, startCheckout, openBillingPortal } from "../../lib/api/billing";
import { money, longDate, relative } from "../../lib/format";
import { friendlyError } from "../../lib/supabase";
import { usePageMeta } from "../../hooks/usePageMeta";
import { cn } from "../../lib/cn";

export default function Billing() {
  usePageMeta({ title: "Billing & credits — Elevate", noIndex: true });

  const [params, setParams] = useSearchParams();
  const toast = useToast();
  const { credits, subscription, refreshBilling } = useAppData();

  const { data: plans, loading: loadingPlans } = useAsync(listPlans, []);
  const { data: ledger, reload: reloadLedger } = useAsync(listCreditHistory, []);
  const { data: payments, reload: reloadPayments } = useAsync(listPayments, []);

  const [tab, setTab] = useState("plans");
  const [busyPlan, setBusyPlan] = useState(null);
  const [portalBusy, setPortalBusy] = useState(false);

  // Coming back from Stripe: confirm, then refresh — the webhook may land a
  // second or two after the redirect, so we poll briefly.
  useEffect(() => {
    if (params.get("checkout") !== "success") return;
    toast.success("Payment received. Your credits will appear within a few seconds.", { title: "Thank you" });

    let tries = 0;
    const interval = setInterval(async () => {
      await Promise.all([refreshBilling(), reloadLedger(), reloadPayments()]);
      if (++tries >= 5) clearInterval(interval);
    }, 2000);

    params.delete("checkout");
    params.delete("session_id");
    setParams(params, { replace: true });

    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const preselected = params.get("plan");

  const buy = async (planId) => {
    setBusyPlan(planId);
    try {
      await startCheckout({ planId });
    } catch (e) {
      toast.error(friendlyError(e));
      setBusyPlan(null);
    }
  };

  const manage = async () => {
    setPortalBusy(true);
    try {
      await openBillingPortal();
    } catch (e) {
      toast.error(friendlyError(e));
      setPortalBusy(false);
    }
  };

  const monthly = (plans || []).filter((p) => p.interval === "month");
  const oneOff = (plans || []).filter((p) => p.interval === "one_time");
  const activePlanId = subscription?.plan_id;

  return (
    <div className="max-w-5xl">
      <PageHeader
        title="Billing & credits"
        description="Your plan, your lesson credits and every payment you've made."
        actions={
          subscription && (
            <Button variant="outline" onClick={manage} loading={portalBusy}>
              <CreditCard size={16} /> Manage subscription
            </Button>
          )
        }
      />

      <div className="grid sm:grid-cols-3 gap-4 mb-8">
        <StatTile
          icon={Ticket}
          label="Lesson credits"
          value={credits}
          sub={credits === 0 ? "Buy credits to book" : "One credit = one lesson"}
          tone={credits > 0 ? "brand" : "warning"}
        />
        <StatTile
          icon={Receipt}
          label="Current plan"
          value={subscription?.plan?.name || "None"}
          sub={
            subscription?.current_period_end
              ? subscription.cancel_at_period_end
                ? `Ends ${longDate(subscription.current_period_end)}`
                : `Renews ${longDate(subscription.current_period_end)}`
              : "Pay as you go"
          }
          tone={subscription ? "success" : "neutral"}
        />
        <StatTile
          icon={CreditCard}
          label="Paid in total"
          value={money((payments || []).filter((p) => p.status === "succeeded").reduce((s, p) => s + p.amount_pence, 0))}
          sub={`${(payments || []).filter((p) => p.status === "succeeded").length} payments`}
          tone="neutral"
        />
      </div>

      {subscription?.status === "past_due" && (
        <Alert tone="error" title="Your last payment failed" className="mb-6">
          Update your card to keep your plan running.{" "}
          <button onClick={manage} className="font-bold underline">
            Update payment method
          </button>
        </Alert>
      )}

      {subscription?.cancel_at_period_end && (
        <Alert tone="warning" title="Your plan is set to end" className="mb-6">
          It stays active until {longDate(subscription.current_period_end)}, and any credits you have keep working.
          Changed your mind?{" "}
          <button onClick={manage} className="font-bold underline">
            Resume it
          </button>
        </Alert>
      )}

      <Tabs
        value={tab}
        onChange={setTab}
        className="mb-6"
        tabs={[
          { id: "plans", label: "Plans" },
          { id: "credits", label: "Credit history", count: (ledger || []).length },
          { id: "payments", label: "Payments", count: (payments || []).length },
        ]}
      />

      {tab === "plans" && (
        <>
          {loadingPlans ? (
            <div className="grid md:grid-cols-3 gap-5">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-[460px] rounded-[var(--radius-lg)]" />
              ))}
            </div>
          ) : (
            <>
              <div className="grid md:grid-cols-3 gap-5 items-start">
                {monthly.map((plan) => (
                  <PlanCard
                    key={plan.id}
                    plan={plan}
                    active={activePlanId === plan.id}
                    highlight={preselected === plan.id}
                    busy={busyPlan === plan.id}
                    onBuy={() => buy(plan.id)}
                    onManage={manage}
                  />
                ))}
              </div>

              {oneOff.length > 0 && (
                <>
                  <SectionHeading
                    title="Just need one lesson?"
                    description="Buy a single credit without committing to a plan. It never expires."
                    className="mt-12 mb-5"
                  />
                  <div className="grid sm:grid-cols-2 gap-5">
                    {oneOff.map((plan) => (
                      <Card key={plan.id} className="flex items-center gap-5">
                        <div className="flex-1">
                          <p className="font-bold text-[15px]">{plan.name}</p>
                          <p className="text-[13px] text-ink-500 mt-0.5 leading-relaxed">{plan.tagline}</p>
                          <p className="font-display font-extrabold text-2xl mt-2">{money(plan.price_pence)}</p>
                        </div>
                        <Button onClick={() => buy(plan.id)} loading={busyPlan === plan.id} variant="dark">
                          Buy
                        </Button>
                      </Card>
                    ))}
                  </div>
                </>
              )}

              <p className="text-[12px] text-ink-400 mt-8 leading-relaxed max-w-2xl">
                Payments are handled by Stripe — your card details never reach Elevate's servers. Cancel a monthly plan
                any time; it stays active until the end of the period you've paid for, and any credits you're holding
                remain usable.
              </p>
            </>
          )}
        </>
      )}

      {tab === "credits" && <CreditHistory rows={ledger} />}
      {tab === "payments" && <PaymentHistory rows={payments} />}
    </div>
  );
}

/* -------------------------------------------------------------------------- */

function PlanCard({ plan, active, highlight, busy, onBuy, onManage }) {
  const featured = Boolean(plan.badge);
  const features = Array.isArray(plan.features) ? plan.features : [];

  return (
    <Card
      className={cn(
        "flex flex-col gap-5 h-full relative",
        (featured || highlight) && "border-brand-600 ring-1 ring-brand-600/15",
        active && "border-success ring-1 ring-success/20",
      )}
    >
      {active ? (
        <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-success text-white text-[11px] font-extrabold px-3 py-1 rounded-full">
          Your plan
        </span>
      ) : (
        featured && (
          <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-brand-600 text-white text-[11px] font-extrabold px-3 py-1 rounded-full whitespace-nowrap">
            {plan.badge}
          </span>
        )
      )}

      <div>
        <h3 className="font-display text-lg font-extrabold tracking-tight">{plan.name}</h3>
        <p className="text-[12.5px] text-ink-500 mt-0.5">{plan.tagline}</p>
      </div>

      <div>
        <div className="flex items-baseline gap-1.5">
          <span className="font-display text-[2.2rem] leading-none font-extrabold tracking-[-0.05em]">
            {money(plan.price_pence)}
          </span>
          <span className="text-[13px] text-ink-500 font-semibold">/month</span>
        </div>
        <p className="text-[12px] text-brand-700 font-bold mt-2">
          {plan.credits_granted} lessons · {plan.effective_rate_text}
        </p>
      </div>

      <ul className="space-y-2 flex-1">
        {features.slice(0, 5).map((f) => (
          <li key={f} className="flex gap-2 items-start text-[12.5px] leading-relaxed">
            <Check size={14} className="text-brand-600 shrink-0 mt-0.5" />
            <span>{f}</span>
          </li>
        ))}
      </ul>

      {active ? (
        <Button variant="outline" fullWidth onClick={onManage}>
          Manage <ExternalLink size={14} />
        </Button>
      ) : (
        <Button variant={featured ? "primary" : "outline"} fullWidth onClick={onBuy} loading={busy}>
          Choose {plan.name}
        </Button>
      )}
    </Card>
  );
}

function CreditHistory({ rows }) {
  if (!rows) return <Skeleton className="h-64 rounded-[var(--radius-lg)]" />;

  if (rows.length === 0) {
    return (
      <EmptyState
        icon={Ticket}
        title="No credit activity yet"
        description="Every credit you're given and every lesson you book will be listed here, so the balance is always explainable."
      />
    );
  }

  return (
    <Card padded={false} className="divide-y divide-line overflow-hidden">
      {rows.map((row) => {
        const positive = row.delta > 0;
        return (
          <div key={row.id} className="flex items-center gap-4 p-4">
            <span
              className={cn(
                "size-9 rounded-full grid place-items-center shrink-0",
                positive ? "bg-success-soft text-success" : "bg-ink-100 text-ink-500",
              )}
            >
              {positive ? <ArrowUpRight size={16} /> : <ArrowDownRight size={16} />}
            </span>
            <div className="flex-1 min-w-0">
              <p className="text-[13.5px] font-bold">{LEDGER_LABELS[row.reason] || row.reason}</p>
              <p className="text-[12px] text-ink-500 truncate">
                {row.booking?.subject || row.note || "—"} · {relative(row.created_at)}
              </p>
            </div>
            <span className={cn("font-display font-extrabold text-lg", positive ? "text-success" : "text-ink-500")}>
              {positive ? "+" : ""}
              {row.delta}
            </span>
          </div>
        );
      })}
    </Card>
  );
}

const LEDGER_LABELS = {
  plan_renewal: "Monthly plan top-up",
  credit_pack: "Credits purchased",
  booking: "Session booked",
  cancellation_refund: "Cancellation refund",
  manual: "Added by Elevate",
};

function PaymentHistory({ rows }) {
  if (!rows) return <Skeleton className="h-64 rounded-[var(--radius-lg)]" />;

  if (rows.length === 0) {
    return (
      <EmptyState
        icon={Receipt}
        title="No payments yet"
        description="Receipts for anything you buy will show up here, and you can always download them from the Stripe portal."
      />
    );
  }

  return (
    <Card padded={false} className="divide-y divide-line overflow-hidden">
      {rows.map((row) => (
        <div key={row.id} className="flex items-center gap-4 p-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <p className="text-[13.5px] font-bold">{row.description || row.plan?.name || "Payment"}</p>
              <Badge
                tone={
                  row.status === "succeeded"
                    ? "success"
                    : row.status === "refunded"
                      ? "neutral"
                      : row.status === "failed"
                        ? "danger"
                        : "warning"
                }
                size="sm"
              >
                {row.status}
              </Badge>
            </div>
            <p className="text-[12px] text-ink-500 mt-0.5">{longDate(row.created_at)}</p>
          </div>
          <div className="text-right shrink-0">
            <p className="font-display font-extrabold text-[15px]">{money(row.amount_pence)}</p>
            {row.receipt_url && (
              <a
                href={row.receipt_url}
                target="_blank"
                rel="noreferrer"
                className="text-[11.5px] font-bold text-brand-600 hover:text-brand-700 inline-flex items-center gap-1"
              >
                Receipt <ExternalLink size={10} />
              </a>
            )}
          </div>
        </div>
      ))}
    </Card>
  );
}
