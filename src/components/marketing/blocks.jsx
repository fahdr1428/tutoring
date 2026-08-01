import { Link } from "react-router-dom";
import { Star, ArrowRight, Check } from "lucide-react";
import { Button, Card, Avatar, Badge } from "../ui";
import { cn } from "../../lib/cn";
import { money } from "../../lib/format";
import { MARQUEE_SUBJECTS } from "../../lib/content";

/** Standard page section with consistent vertical rhythm and background options. */
export function Section({ tone = "paper", className, children, id }) {
  const tones = {
    paper: "bg-paper",
    white: "bg-surface",
    dark: "bg-ink-900 text-white",
    brand: "bg-brand-600 text-white",
  };
  return (
    <section id={id} className={cn("py-16 md:py-24", tones[tone], className)}>
      <div className="container-page">{children}</div>
    </section>
  );
}

/** Marquee of subject names — cheap movement that signals breadth at a glance. */
export function SubjectMarquee() {
  const items = [...MARQUEE_SUBJECTS, ...MARQUEE_SUBJECTS];
  return (
    <div className="bg-ink-900 py-4 overflow-hidden" aria-hidden>
      <div className="flex w-max animate-[marquee_38s_linear_infinite]">
        {items.map((subject, i) => (
          <span
            key={i}
            className={cn(
              "px-7 text-[13px] font-semibold whitespace-nowrap border-r border-ink-800",
              i % 3 === 0 ? "text-white" : "text-ink-500",
            )}
          >
            {subject}
          </span>
        ))}
      </div>
    </div>
  );
}

export function StatGrid({ stats, dark, className }) {
  return (
    <div className={cn("grid grid-cols-2 md:grid-cols-4 gap-6 md:gap-8", className)}>
      {stats.map((s) => (
        <div key={s.label}>
          <div
            className={cn(
              "font-display font-extrabold text-[clamp(1.6rem,3.4vw,2.4rem)] tracking-[-0.04em]",
              dark ? "text-brand-400" : "text-ink-900",
            )}
          >
            {s.value}
          </div>
          <div className={cn("text-[11px] font-bold uppercase tracking-wider mt-1", dark ? "text-ink-500" : "text-ink-500")}>
            {s.label}
          </div>
        </div>
      ))}
    </div>
  );
}

/** Tutor card used on the home page and the tutor directory. */
export function TutorCard({ tutor }) {
  const rate = tutor.hourly_rate_pence ? money(tutor.hourly_rate_pence) : null;
  return (
    <Card interactive className="flex flex-col gap-4" as={Link} to={`/tutors/${tutor.slug || tutor.id}`}>
      <div className="flex items-start gap-4">
        <Avatar name={tutor.full_name} src={tutor.avatar_url} size="lg" />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-display text-lg font-extrabold tracking-tight">{tutor.full_name}</h3>
            {tutor.badge && <Badge tone="brand" size="sm">{tutor.badge}</Badge>}
          </div>
          <p className="text-[13px] text-ink-500 mt-0.5">{tutor.tagline || tutor.headline}</p>
          <div className="flex items-center gap-3 mt-2 text-[12px]">
            {tutor.rating > 0 && (
              <span className="inline-flex items-center gap-1 font-bold text-ink-900">
                <Star size={13} className="fill-amber-400 text-amber-400" />
                {Number(tutor.rating).toFixed(1)}
                <span className="text-ink-400 font-medium">({tutor.review_count})</span>
              </span>
            )}
            {rate && <span className="font-display font-extrabold text-brand-600">{rate}/hr</span>}
          </div>
        </div>
      </div>

      {tutor.bio && <p className="text-[13px] text-ink-500 leading-relaxed line-clamp-3">{tutor.bio}</p>}

      <div className="flex flex-wrap gap-1.5 mt-auto pt-1">
        {(tutor.subjects || []).slice(0, 4).map((s) => (
          <span key={s} className="bg-brand-50 text-brand-700 px-2.5 py-1 rounded-md text-[11px] font-semibold">
            {s}
          </span>
        ))}
        {(tutor.subjects || []).length > 4 && (
          <span className="text-[11px] text-ink-400 self-center font-semibold">
            +{tutor.subjects.length - 4} more
          </span>
        )}
      </div>

      <span className="inline-flex items-center gap-1.5 text-[13px] font-bold text-brand-600 group">
        View profile
        <ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" />
      </span>
    </Card>
  );
}

/** Closing call-to-action band, repeated at the bottom of most pages. */
export function CtaBand({
  title = "Ready to see what a term of proper support does?",
  description = "Create an account in under a minute, pick a slot that suits you and meet your tutor in the classroom.",
  primary = { label: "Get started", to: "/signup" },
  secondary = { label: "See pricing", to: "/pricing" },
}) {
  return (
    <section className="bg-brand-600 text-white py-16 md:py-20 relative overflow-hidden">
      <div className="aurora opacity-40" />
      <div className="container-page relative text-center max-w-2xl mx-auto">
        <h2 className="text-white text-[clamp(1.75rem,4vw,2.75rem)] mb-4">{title}</h2>
        <p className="text-[15px] text-white/80 leading-relaxed mb-8">{description}</p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Button to={primary.to} size="lg" variant="white">
            {primary.label} <ArrowRight size={17} />
          </Button>
          {secondary && (
            <Button
              to={secondary.to}
              size="lg"
              variant="outline"
              className="border-white/35 text-white hover:bg-white/10 hover:border-white/60"
            >
              {secondary.label}
            </Button>
          )}
        </div>
      </div>
    </section>
  );
}

export function FeatureList({ items, className, tone = "brand" }) {
  return (
    <ul className={cn("space-y-2.5", className)}>
      {items.map((item) => (
        <li key={item} className="flex gap-2.5 items-start text-[13px] leading-relaxed">
          <Check size={15} className={cn("shrink-0 mt-0.5", tone === "brand" ? "text-brand-600" : "text-success")} />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

/** Two-column "service" card used on the university and career pages. */
export function ServiceCard({ icon, title, price, description, points }) {
  return (
    <Card className="flex flex-col gap-3.5 h-full">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="size-11 rounded-[var(--radius-md)] bg-brand-50 grid place-items-center text-xl">{icon}</span>
          <h3 className="font-display text-base font-extrabold tracking-tight">{title}</h3>
        </div>
        {price && <span className="font-display font-extrabold text-brand-600 text-sm whitespace-nowrap">{price}</span>}
      </div>
      {description && <p className="text-[13px] text-ink-500 leading-relaxed">{description}</p>}
      <FeatureList items={points} className="mt-auto" />
      <Button to="/signup" size="sm" variant="soft" className="mt-2 w-fit">
        Book this <ArrowRight size={14} />
      </Button>
    </Card>
  );
}
