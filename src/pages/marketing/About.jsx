import { Card, SectionHeading } from "../../components/ui";
import { Section, StatGrid, CtaBand } from "../../components/marketing/blocks";
import { COMPANY, STATS } from "../../lib/content";
import { usePageMeta } from "../../hooks/usePageMeta";

const VALUES = [
  {
    title: "Teach the concept, not the mark scheme",
    body: "Drilling past papers works until the question is phrased differently. We build the underlying understanding first, because that's the part that transfers.",
  },
  {
    title: "Say the honest thing",
    body: "If a target grade isn't realistic in the time left, we say so and plan for the one that is. Students can tell when they're being managed.",
  },
  {
    title: "Fewer students, properly taught",
    body: "We cap how many students each tutor takes. It's a smaller business than it could be, and a better one to be a student at.",
  },
  {
    title: "The tools should disappear",
    body: "Nobody signs up for software. The platform exists so that booking, joining and asking a question take seconds instead of being a chore.",
  },
];

export default function About() {
  usePageMeta({
    title: "About Elevate — why we built it",
    description:
      "Elevate is a small tutoring company built around one idea: students need structure, honesty and a mentor who's been there recently.",
  });

  return (
    <>
      <section className="relative pt-28 pb-16 md:pt-36 overflow-hidden">
        <div className="aurora" />
        <div className="container-page relative max-w-3xl">
          <span className="eyebrow">Our story</span>
          <h1 className="text-[clamp(2rem,5vw,3.4rem)] mt-6 mb-6">
            We built the support we <span className="text-brand-600">wished we'd had.</span>
          </h1>
          <div className="space-y-5 text-[16px] text-ink-500 leading-[1.85]">
            <p>
              Elevate started from a specific frustration: watching capable students fall behind, not because they
              couldn't do the work, but because nobody had shown them how to approach it. School moves at the pace of
              thirty people. Some students need someone to slow down for twenty minutes on the one thing that isn't
              landing.
            </p>
            <p>
              Most tutoring companies stop at grades. But the students we work with also need help choosing a course,
              writing a personal statement that sounds like a human wrote it, and eventually turning up to an interview
              without falling apart. That's why the same people who teach you Maths on a Tuesday will also read your CV
              in October.
            </p>
            <p>
              And they need a platform that doesn't get in the way. Before this one existed, a lesson meant a WhatsApp
              message to agree a time, a Zoom link pasted somewhere, and notes that lived in a notebook nobody could
              find again. Now it's one place: your sessions, your classroom, your tutor, your record of what you've
              covered.
            </p>
          </div>
        </div>
      </section>

      <Section tone="dark" className="grid-texture">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-20 items-center">
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-[0.15em] text-ink-500 mb-4">Mission</p>
            <h2 className="text-white text-[clamp(1.5rem,3vw,2.4rem)] leading-[1.2] mb-5">
              "To help students unlock academic, professional and personal success."
            </h2>
            <p className="text-[14px] text-ink-400 leading-[1.8]">
              Tutoring, mentorship, career coaching and a modern classroom — under one roof, from people who remember
              what it was like to be sitting where you are.
            </p>
          </div>
          <StatGrid stats={STATS} dark className="grid-cols-2" />
        </div>
      </Section>

      <Section>
        <SectionHeading
          eyebrow="How we work"
          title="Four things we won't compromise on"
          align="center"
          className="mb-12"
        />
        <div className="grid md:grid-cols-2 gap-5">
          {VALUES.map((v) => (
            <Card key={v.title}>
              <h3 className="font-display text-lg font-extrabold tracking-tight mb-2.5">{v.title}</h3>
              <p className="text-[13.5px] text-ink-500 leading-relaxed">{v.body}</p>
            </Card>
          ))}
        </div>
      </Section>

      <CtaBand
        title={`Come and see if we're right for you`}
        description={`Based in ${COMPANY.city}, teaching students anywhere. Say hello and we'll tell you honestly whether we can help.`}
        primary={{ label: "Get started", to: "/signup" }}
        secondary={{ label: "Contact us", to: "/contact" }}
      />
    </>
  );
}
