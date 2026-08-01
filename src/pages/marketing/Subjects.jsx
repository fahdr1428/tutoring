import { useState } from "react";
import { Check, ArrowRight } from "lucide-react";
import { Button, Card, Tabs } from "../../components/ui";
import { Section, CtaBand } from "../../components/marketing/blocks";
import { SUBJECTS } from "../../lib/content";
import { usePageMeta } from "../../hooks/usePageMeta";

export default function Subjects() {
  const [active, setActive] = useState(SUBJECTS[0].id);
  const subject = SUBJECTS.find((s) => s.id === active);

  usePageMeta({
    title: "Subjects — GCSE, A-Level and IB tutoring | Elevate",
    description:
      "Maths, Physics, Economics and Biology tutoring for GCSE, A-Level and IB. AQA, Edexcel, OCR and IB HL/SL covered by specialist tutors.",
  });

  return (
    <>
      <section className="bg-ink-900 text-white pt-32 pb-16 md:pt-40 md:pb-20 grid-texture relative overflow-hidden">
        <div className="container-page relative">
          <span className="eyebrow eyebrow-dark">Academic tutoring</span>
          <h1 className="text-white text-[clamp(2.2rem,6vw,3.8rem)] max-w-2xl mt-6 mb-5">
            Taught to your specification, not a generic one.
          </h1>
          <p className="text-[16px] text-ink-400 max-w-lg leading-relaxed mb-8">
            Tell us your exam board when you book and your tutor prepares against that syllabus — the right topics, the
            right mark schemes, the right past papers.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button to="/signup" size="lg">
              Book a session <ArrowRight size={17} />
            </Button>
            <Button
              to="/pricing"
              size="lg"
              variant="outline"
              className="border-ink-700 text-white hover:bg-white/10 hover:border-ink-500"
            >
              See pricing
            </Button>
          </div>
        </div>
      </section>

      <Section>
        <Tabs
          tabs={SUBJECTS.map((s) => ({ id: s.id, label: `${s.icon} ${s.name}` }))}
          value={active}
          onChange={setActive}
          className="mb-10"
        />

        <div className="grid lg:grid-cols-2 gap-12">
          <div>
            <h2 className="text-3xl mb-4">{subject.name}</h2>
            <p className="text-[15px] text-ink-500 leading-[1.8] mb-7">{subject.blurb}</p>

            <div className="space-y-5 mb-8">
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-[0.1em] text-ink-500 mb-2.5">Levels</p>
                <div className="flex flex-wrap gap-2">
                  {subject.levels.map((l) => (
                    <span key={l} className="bg-brand-50 text-brand-700 px-3 py-1.5 rounded-md text-[12px] font-semibold">
                      {l}
                    </span>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-[0.1em] text-ink-500 mb-2.5">Exam boards</p>
                <div className="flex flex-wrap gap-2">
                  {subject.boards.map((b) => (
                    <span key={b} className="bg-surface border border-line px-3 py-1.5 rounded-md text-[12px] font-medium">
                      {b}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <Button to="/signup">Book {subject.name}</Button>
              <Button to="/tutors" variant="outline">
                See who teaches it
              </Button>
            </div>
          </div>

          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-[0.1em] text-ink-500 mb-3">Topics covered</p>
            <div className="grid sm:grid-cols-2 gap-2.5">
              {subject.topics.map((t) => (
                <Card key={t} padded={false} className="px-4 py-3 flex items-center gap-2.5">
                  <Check size={15} className="text-brand-600 shrink-0" />
                  <span className="text-[13px] font-medium">{t}</span>
                </Card>
              ))}
            </div>

            <Card className="mt-6 bg-brand-50/60 border-brand-100">
              <p className="text-[13px] text-ink-600 leading-relaxed">
                <strong className="text-ink-900">Don't see your topic?</strong> These are the areas students ask for
                most, not a limit. Message us with what you're covering and we'll tell you honestly whether we're the
                right people for it.
              </p>
            </Card>
          </div>
        </div>
      </Section>

      <CtaBand />
    </>
  );
}
