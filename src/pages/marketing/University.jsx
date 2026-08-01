import { ArrowRight } from "lucide-react";
import { Button, SectionHeading } from "../../components/ui";
import { Section, ServiceCard, StatGrid, CtaBand } from "../../components/marketing/blocks";
import { UNIVERSITY_SERVICES } from "../../lib/content";
import { usePageMeta } from "../../hooks/usePageMeta";

const UNI_STATS = [
  { value: "85%", label: "Got their first choice" },
  { value: "3×", label: "More Oxbridge offers" },
  { value: "120+", label: "Applications supported" },
  { value: "4.9★", label: "Average rating" },
];

export default function University() {
  usePageMeta({
    title: "University applications — personal statements & interviews | Elevate",
    description:
      "Personal statement coaching, UCAS strategy and Oxbridge interview preparation. 85% of the students we support get their first-choice offer.",
  });

  return (
    <>
      <section className="relative pt-28 pb-14 md:pt-36 bg-surface overflow-hidden">
        <div className="aurora" />
        <div className="container-page relative">
          <span className="eyebrow">University applications</span>
          <h1 className="text-[clamp(2.2rem,6vw,3.8rem)] max-w-3xl mt-6 mb-5">
            Get into the university <span className="text-brand-600">you deserve.</span>
          </h1>
          <p className="text-[16px] text-ink-500 max-w-lg leading-relaxed mb-8">
            Personal statements, UCAS strategy and interview preparation for Oxbridge, Russell Group and everywhere
            else. From people who went through it recently enough to remember how it felt.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button to="/signup" size="lg">
              Book a consultation <ArrowRight size={17} />
            </Button>
            <Button to="/contact" size="lg" variant="outline">
              Ask a question first
            </Button>
          </div>
        </div>
      </section>

      <Section tone="dark" className="py-12 md:py-14">
        <StatGrid stats={UNI_STATS} dark />
      </Section>

      <Section>
        <SectionHeading
          eyebrow="What we help with"
          title="Support at each stage of the application"
          description="Take one piece or the whole process. Prices depend on how many rounds of feedback you want."
          className="mb-10"
        />
        <div className="grid md:grid-cols-2 gap-5">
          {UNIVERSITY_SERVICES.map((s) => (
            <ServiceCard key={s.title} {...s} />
          ))}
        </div>
      </Section>

      <CtaBand
        title="Deadlines come round faster than you think"
        description="The best statements go through five or six drafts. Start early and you'll have the time to make it good."
        primary={{ label: "Start your application", to: "/signup" }}
        secondary={{ label: "See pricing", to: "/pricing" }}
      />
    </>
  );
}
