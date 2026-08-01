import { ArrowRight } from "lucide-react";
import { Button, SectionHeading, Card } from "../../components/ui";
import { Section, ServiceCard, CtaBand } from "../../components/marketing/blocks";
import { CAREER_SERVICES } from "../../lib/content";
import { usePageMeta } from "../../hooks/usePageMeta";

export default function Career() {
  usePageMeta({
    title: "CV & career coaching for students — Elevate",
    description:
      "CV rewrites, LinkedIn optimisation, interview coaching and career mentorship for students and graduates chasing their first internship.",
  });

  return (
    <>
      <section className="relative pt-28 pb-14 md:pt-36 overflow-hidden">
        <div className="aurora" />
        <div className="container-page relative">
          <span className="eyebrow">Career development</span>
          <h1 className="text-[clamp(2.2rem,6vw,3.8rem)] max-w-3xl mt-6 mb-5">
            From student to <span className="text-brand-600">career-ready.</span>
          </h1>
          <p className="text-[16px] text-ink-500 max-w-lg leading-relaxed mb-8">
            Grades open the door; a decent CV and a calm interview get you through it. We help with the part school
            never covers.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button to="/signup" size="lg">
              Book a session <ArrowRight size={17} />
            </Button>
            <Button to="/contact" size="lg" variant="outline">
              Ask a question
            </Button>
          </div>
        </div>
      </section>

      <Section tone="white">
        <SectionHeading
          eyebrow="What we offer"
          title="Practical help, priced honestly"
          description="Every piece of work comes back with specific, line-level feedback — not a template and a good-luck message."
          className="mb-10"
        />
        <div className="grid md:grid-cols-2 gap-5">
          {CAREER_SERVICES.map((s) => (
            <ServiceCard key={s.title} {...s} />
          ))}
        </div>
      </Section>

      <Section>
        <div className="grid lg:grid-cols-2 gap-10 items-center">
          <SectionHeading
            eyebrow="Why it works"
            title="We were doing these applications recently"
            description="Not careers advice from 1998. Our tutors have been through current assessment centres, video interviews and online tests — and know what actually gets filtered out."
          />
          <div className="grid sm:grid-cols-2 gap-4">
            {[
              { n: "80+", l: "Internships secured" },
              { n: "6 wks", l: "Median time to first offer" },
              { n: "3×", l: "More recruiter messages after a LinkedIn rewrite" },
              { n: "100%", l: "Get written feedback, not just a call" },
            ].map((s) => (
              <Card key={s.l} className="text-center py-7">
                <div className="font-display font-extrabold text-3xl tracking-[-0.04em] text-brand-600">{s.n}</div>
                <div className="text-[12px] text-ink-500 mt-1.5 leading-snug">{s.l}</div>
              </Card>
            ))}
          </div>
        </div>
      </Section>

      <CtaBand
        title="Applications open earlier every year"
        description="Spring internships close in the autumn. If you're thinking about it now, you're already in good time."
        primary={{ label: "Get started", to: "/signup" }}
      />
    </>
  );
}
