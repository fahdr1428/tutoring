import { useState } from "react";
import { Check, ArrowRight, Sparkles, ShieldCheck, RefreshCw, Calendar } from "lucide-react";
import { Button, Card, SectionHeading, Badge, Alert, Skeleton } from "../../components/ui";
import { Section, CtaBand } from "../../components/marketing/blocks";
import { useAsync } from "../../hooks/useAsync";
import { listPlans } from "../../lib/api/billing";
import { money } from "../../lib/format";
import { cn } from "../../lib/cn";
import { FAQS, FALLBACK_PLANS } from "../../lib/content";
import { usePageMeta } from "../../hooks/usePageMeta";
import { useAuth } from "../../lib/auth";

export default function Pricing() {
  usePageMeta({
    title: "Pricing — Elevate tutoring plans from £24.50 an hour",
    description:
      "Simple lesson-credit pricing. Pay as you go, or a monthly plan from £108. Cancel free up to 24 hours before a session and keep the credit.",
  });

  const { data, loading, error } = useAsync(listPlans, [], { timeoutMs: 6000 });
  const { user } = useAuth();

  // Never show an empty pricing page: if the database is slow or unreachable,
  // fall back to the same plans it was seeded with.
  const plans = data?.length ? data : FALLBACK_PLANS;
  const usingFallback = !data?.length && !loading;

  const monthly = plans.filter((p) => p.interval === "month");
  const oneOff = plans.filter((p) => p.interval === "one_time");

  return (
    <>
      <section className="relative pt-28 pb-14 md:pt-36 overflow-hidden">
        <div className="aurora" />
        <div className="container-page relative text-center max-w-2xl mx-auto">
          <span className="eyebrow mx-auto">
            <Sparkles size={13} /> Straightforward pricing
          </span>
          <h1 className="text-[clamp(2.2rem,5.5vw,3.6rem)] mt-6 mb-5">
            One credit. <span className="text-brand-600">One lesson.</span>
          </h1>
          <p className="text-[16px] text-ink-500 leading-relaxed">
            Every plan gives you lesson credits. One credit books one 60-minute session with any tutor. Cancel more
            than 24 hours ahead and the credit goes straight back — no arguments, no admin fee.
          </p>
        </div>
      </section>

      <Section className="pt-0">
        {error && usingFallback && (
          <Alert tone="warning" className="mb-8">
            We couldn't reach our pricing service just now, so these are our standard plans. Prices are confirmed at
            checkout before you pay anything.
          </Alert>
        )}

        {loading ? (
          <div className="grid md:grid-cols-3 gap-5">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-[520px] rounded-[var(--radius-lg)]" />
            ))}
          </div>
        ) : (
          <>
            <div className="grid md:grid-cols-3 gap-5 items-start">
              {monthly.map((plan) => (
                <PlanCard key={plan.id} plan={plan} signedIn={!!user} />
              ))}
            </div>

            {oneOff.length > 0 && (
              <div className="mt-6 grid md:grid-cols-3 gap-5">
                {oneOff.map((plan) => (
                  <Card key={plan.id} className="md:col-span-3 flex flex-col md:flex-row md:items-center gap-6">
                    <div className="flex-1">
                      <div className="flex items-center gap-2.5 mb-1.5">
                        <h3 className="font-display text-lg font-extrabold tracking-tight">{plan.name}</h3>
                        <Badge tone="neutral" size="sm">
                          No commitment
                        </Badge>
                      </div>
                      <p className="text-[13.5px] text-ink-500 leading-relaxed max-w-xl">{plan.description}</p>
                    </div>
                    <div className="flex items-center gap-6 md:gap-8">
                      <div>
                        <div className="font-display text-3xl font-extrabold tracking-[-0.04em]">
                          {money(plan.price_pence)}
                        </div>
                        <div className="text-[11px] text-ink-500 font-semibold uppercase tracking-wide">
                          per session
                        </div>
                      </div>
                      <Button to={user ? "/app/billing" : "/signup"} variant="dark">
                        Buy a single lesson
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </>
        )}

        <div className="grid sm:grid-cols-3 gap-4 mt-10">
          {[
            { icon: RefreshCw, title: "Cancel any time", body: "Stop a monthly plan from your billing page. It stays active until the period you've paid for ends." },
            { icon: Calendar, title: "Free rescheduling", body: "Move or cancel a session up to 24 hours before it starts and you keep the credit." },
            { icon: ShieldCheck, title: "Secure payments", body: "Card details go straight to Stripe. We never see or store them." },
          ].map((item) => (
            <Card key={item.title} className="flex gap-3.5">
              <item.icon size={19} className="text-brand-600 shrink-0 mt-0.5" />
              <div>
                <h3 className="text-sm font-bold mb-1">{item.title}</h3>
                <p className="text-[12.5px] text-ink-500 leading-relaxed">{item.body}</p>
              </div>
            </Card>
          ))}
        </div>
      </Section>

      <Section tone="white">
        <SectionHeading
          eyebrow="Questions"
          title="Before you commit"
          align="center"
          className="mb-10"
        />
        <div className="max-w-3xl mx-auto divide-y divide-line border-y border-line">
          {FAQS.slice(0, 5).map((faq) => (
            <FaqRow key={faq.q} {...faq} />
          ))}
        </div>
        <div className="text-center mt-8">
          <Button to="/faq" variant="outline" size="sm">
            All questions <ArrowRight size={14} />
          </Button>
        </div>
      </Section>

      <CtaBand
        title="Not ready to pick a plan?"
        description="Create a free account first. You can browse tutors and their real availability before you pay for anything."
        primary={{ label: "Create free account", to: "/signup" }}
        secondary={{ label: "Talk to us", to: "/contact" }}
      />
    </>
  );
}

/* -------------------------------------------------------------------------- */

function PlanCard({ plan, signedIn }) {
  const featured = Boolean(plan.badge);
  const features = Array.isArray(plan.features) ? plan.features : [];

  return (
    <Card
      className={cn(
        "flex flex-col gap-5 h-full relative",
        featured && "border-brand-600 shadow-[var(--shadow-lg)] md:-translate-y-3 ring-1 ring-brand-600/15",
      )}
    >
      {featured && (
        <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-brand-600 text-white text-[11px] font-extrabold px-3 py-1 rounded-full whitespace-nowrap">
          {plan.badge}
        </span>
      )}

      <div>
        <h3 className="font-display text-xl font-extrabold tracking-tight">{plan.name}</h3>
        <p className="text-[13px] text-ink-500 mt-1">{plan.tagline}</p>
      </div>

      <div>
        <div className="flex items-baseline gap-1.5">
          <span className="font-display text-[2.6rem] leading-none font-extrabold tracking-[-0.05em]">
            {money(plan.price_pence)}
          </span>
          <span className="text-sm text-ink-500 font-semibold">/month</span>
        </div>
        <p className="text-[12px] text-brand-700 font-bold mt-2">
          {plan.credits_granted} lessons · {plan.effective_rate_text}
        </p>
      </div>

      <p className="text-[13px] text-ink-500 leading-relaxed">{plan.description}</p>

      <ul className="space-y-2.5 flex-1">
        {features.map((f) => (
          <li key={f} className="flex gap-2.5 items-start text-[13px] leading-relaxed">
            <Check size={15} className="text-brand-600 shrink-0 mt-0.5" />
            <span>{f}</span>
          </li>
        ))}
      </ul>

      <Button
        to={signedIn ? `/app/billing?plan=${plan.id}` : `/signup?plan=${plan.id}`}
        variant={featured ? "primary" : "outline"}
        fullWidth
        size="lg"
      >
        Choose {plan.name}
      </Button>
    </Card>
  );
}

function FaqRow({ q, a }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="w-full flex items-start justify-between gap-4 py-5 text-left"
      >
        <span className="font-display text-[15px] font-extrabold tracking-tight">{q}</span>
        <span className={cn("text-brand-600 text-xl leading-none transition-transform shrink-0", open && "rotate-45")}>
          +
        </span>
      </button>
      {open && <p className="text-[13.5px] text-ink-500 leading-relaxed pb-5 -mt-1 max-w-2xl">{a}</p>}
    </div>
  );
}
