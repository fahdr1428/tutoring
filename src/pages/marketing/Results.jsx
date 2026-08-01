import { Star } from "lucide-react";
import { Card, Badge, SectionHeading } from "../../components/ui";
import { Section, StatGrid, CtaBand } from "../../components/marketing/blocks";
import { useAsync } from "../../hooks/useAsync";
import { listPublicReviews } from "../../lib/api/engagement";
import { TESTIMONIALS, STATS } from "../../lib/content";
import { usePageMeta } from "../../hooks/usePageMeta";

export default function Results() {
  usePageMeta({
    title: "Student results — Elevate",
    description:
      "Grade improvements, university offers and internship wins from Elevate students. 92% improve their grade; 85% get their first-choice university.",
  });

  const { data } = useAsync(listPublicReviews, [], { timeoutMs: 6000 });

  // Prefer real reviews once they exist; fall back to the founding testimonials.
  const items = data?.length
    ? data.map((r) => ({
        quote: r.comment,
        name: r.tutor?.full_name ? `Student of ${r.tutor.full_name.split(" ")[0]}` : "Elevate student",
        outcome: r.outcome || `${r.rating}★`,
        kind: "tutoring",
      }))
    : TESTIMONIALS;

  return (
    <>
      <section className="relative pt-28 pb-12 md:pt-36 overflow-hidden">
        <div className="aurora" />
        <div className="container-page relative text-center max-w-2xl mx-auto">
          <span className="eyebrow mx-auto">Results</span>
          <h1 className="text-[clamp(2.2rem,5.5vw,3.6rem)] mt-6 mb-5">
            Real students.
            <br />
            Real outcomes.
          </h1>
          <p className="text-[16px] text-ink-500 leading-relaxed">
            Grade jumps, offers and internships. These are the outcomes students told us about — not projections.
          </p>
        </div>
      </section>

      <Section tone="dark" className="py-12 md:py-14">
        <StatGrid stats={STATS} dark />
      </Section>

      <Section tone="white">
        <div className="columns-1 sm:columns-2 lg:columns-3 gap-4">
          {items.map((t, i) => (
            <Card key={i} className="mb-4 break-inside-avoid inline-block w-full">
              <div className="flex gap-0.5 mb-3">
                {Array.from({ length: 5 }).map((_, j) => (
                  <Star key={j} size={13} className="fill-amber-400 text-amber-400" />
                ))}
              </div>
              <p className="text-[13.5px] text-ink-700 leading-relaxed mb-4">"{t.quote}"</p>
              <div className="flex items-center justify-between gap-3">
                <span className="text-[12px] font-bold">{t.name}</span>
                <Badge tone={t.kind === "career" ? "success" : t.kind === "university" ? "warning" : "brand"} size="sm">
                  {t.outcome}
                </Badge>
              </div>
            </Card>
          ))}
        </div>
      </Section>

      <Section>
        <SectionHeading
          align="center"
          eyebrow="Honest note"
          title="What we don't promise"
          description="No tutor can guarantee a grade — anyone who says otherwise is selling something. What we can promise is a specialist who knows your board, a structured plan, and someone who notices when you've stopped doing the work."
          className="max-w-2xl"
        />
      </Section>

      <CtaBand
        title="You could be next."
        description="Join the students who stopped hoping it would click and did something about it."
        primary={{ label: "Start now", to: "/signup" }}
      />
    </>
  );
}
