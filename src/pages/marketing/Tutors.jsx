import { Section, TutorCard, CtaBand, StatGrid } from "../../components/marketing/blocks";
import { SectionHeading, SkeletonList, Alert } from "../../components/ui";
import { useAsync } from "../../hooks/useAsync";
import { listTutors } from "../../lib/api/profiles";
import { FALLBACK_TUTORS, STATS } from "../../lib/content";
import { usePageMeta } from "../../hooks/usePageMeta";

export default function Tutors() {
  usePageMeta({
    title: "Our tutors — Elevate",
    description:
      "Meet the Elevate tutors. Specialists in GCSE, A-Level and IB Maths, Physics, Economics and Biology, teaching one-to-one from £24.50 an hour.",
  });

  const { data, loading, error } = useAsync(listTutors, [], { timeoutMs: 6000 });
  const tutors = data?.length ? data : FALLBACK_TUTORS;

  return (
    <>
      <section className="relative pt-28 pb-12 md:pt-36 overflow-hidden">
        <div className="aurora" />
        <div className="container-page relative text-center max-w-2xl mx-auto">
          <span className="eyebrow mx-auto">Our tutors</span>
          <h1 className="text-[clamp(2.2rem,5.5vw,3.6rem)] mt-6 mb-5">Meet the people you'll actually learn with</h1>
          <p className="text-[16px] text-ink-500 leading-relaxed">
            Not a marketplace of strangers. Two tutors who take a limited number of students so every one of them gets
            proper attention — and the same familiar face each week.
          </p>
        </div>
      </section>

      <Section className="pt-4">
        {error && !data?.length && (
          <Alert tone="warning" className="mb-6">
            We couldn't reach our tutor directory just now, so these are our standard profiles. Live availability will
            show once you're signed in.
          </Alert>
        )}
        {loading && !data ? (
          <SkeletonList rows={2} />
        ) : (
          <div className="grid md:grid-cols-2 gap-5">
            {tutors.map((t) => (
              <TutorCard key={t.id} tutor={t} />
            ))}
          </div>
        )}
      </Section>

      <Section tone="dark" className="grid-texture">
        <SectionHeading
          dark
          align="center"
          eyebrow="Track record"
          title="What that looks like in numbers"
          className="mb-12"
        />
        <StatGrid stats={STATS} dark />
      </Section>

      <CtaBand
        title="Book your first session"
        description="Pick a tutor, choose a slot from their real calendar and meet them in the classroom."
        primary={{ label: "Get started", to: "/signup" }}
        secondary={{ label: "See pricing", to: "/pricing" }}
      />
    </>
  );
}
