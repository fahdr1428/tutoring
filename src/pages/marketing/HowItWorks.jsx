import { Video, MessageSquare, CalendarCheck, NotebookPen, Wallet, ShieldCheck } from "lucide-react";
import { Card, SectionHeading } from "../../components/ui";
import { Section, CtaBand } from "../../components/marketing/blocks";
import { HOW_IT_WORKS } from "../../lib/content";
import { usePageMeta } from "../../hooks/usePageMeta";

const CAPABILITIES = [
  {
    icon: CalendarCheck,
    title: "Booking that reflects reality",
    body: "Your tutor sets their weekly hours and blocks out time off. You only ever see slots that are genuinely free, and the moment you take one it's locked — the database refuses to double-book, so two students can't claim the same hour.",
  },
  {
    icon: Video,
    title: "The classroom is part of the site",
    body: "Click Join and the video call opens inside Elevate. HD video, screen sharing and a shared whiteboard, running in your browser. There's a pre-join screen to check your camera and microphone first, so the lesson doesn't start with 'can you hear me?'.",
  },
  {
    icon: MessageSquare,
    title: "Messaging that isn't a group chat",
    body: "One thread per student and tutor, delivered instantly, with typing indicators and read receipts. Ask a question at 9pm, get an answer in the morning, and it's all still there next term when you need to look it up.",
  },
  {
    icon: NotebookPen,
    title: "A record of every lesson",
    body: "After each session your tutor writes up what was covered, what to practise and how confident you looked. It builds into a term-by-term picture of where you actually are — useful for you, and for parents who'd like to know.",
  },
  {
    icon: Wallet,
    title: "Credits instead of invoices",
    body: "A plan tops your balance up each month; one credit books one lesson. Cancel more than 24 hours ahead and the credit returns automatically. Every movement is listed on your billing page, so the maths is always checkable.",
  },
  {
    icon: ShieldCheck,
    title: "Built so your data stays yours",
    body: "Permissions are enforced by the database itself, not just hidden in the interface. A student can only ever load their own sessions and messages — even if someone went looking with developer tools.",
  },
];

export default function HowItWorks() {
  usePageMeta({
    title: "How Elevate works — booking, live classroom and messaging",
    description:
      "See how Elevate works: book against your tutor's real availability, join the live video classroom in your browser, and message your tutor between sessions.",
  });

  return (
    <>
      <section className="relative pt-28 pb-14 md:pt-36 overflow-hidden">
        <div className="aurora" />
        <div className="container-page relative text-center max-w-2xl mx-auto">
          <span className="eyebrow mx-auto">How it works</span>
          <h1 className="text-[clamp(2.2rem,5.5vw,3.6rem)] mt-6 mb-5">
            Sign up today, learn <span className="text-brand-600">tomorrow.</span>
          </h1>
          <p className="text-[16px] text-ink-500 leading-relaxed">
            No discovery call, no onboarding form the length of a mortgage application. Four steps from stranger to
            first lesson.
          </p>
        </div>
      </section>

      <Section className="pt-4">
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5">
          {HOW_IT_WORKS.map((step) => (
            <Card key={step.step} className="flex flex-col gap-3">
              <span className="font-display font-extrabold text-brand-600 text-sm">{step.step}</span>
              <h3 className="font-display text-lg font-extrabold tracking-tight">{step.title}</h3>
              <p className="text-[13px] text-ink-500 leading-relaxed">{step.description}</p>
            </Card>
          ))}
        </div>
      </Section>

      <Section tone="white">
        <SectionHeading
          eyebrow="Under the hood"
          title="What you're actually getting"
          description="The parts of the product that matter once you're a few weeks in — not just on the day you sign up."
          align="center"
          className="mb-12"
        />
        <div className="grid md:grid-cols-2 gap-5">
          {CAPABILITIES.map((c) => (
            <Card key={c.title} className="flex gap-4">
              <span className="size-11 shrink-0 rounded-[var(--radius-md)] bg-brand-50 text-brand-600 grid place-items-center">
                <c.icon size={20} />
              </span>
              <div>
                <h3 className="font-display text-base font-extrabold tracking-tight mb-1.5">{c.title}</h3>
                <p className="text-[13px] text-ink-500 leading-relaxed">{c.body}</p>
              </div>
            </Card>
          ))}
        </div>
      </Section>

      <CtaBand />
    </>
  );
}
