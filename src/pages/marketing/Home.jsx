import { Link } from "react-router-dom";
import {
  ArrowRight,
  Video,
  MessageSquare,
  CalendarCheck,
  NotebookPen,
  ShieldCheck,
  Sparkles,
  Star,
  Mic,
  MonitorUp,
  PhoneOff,
} from "lucide-react";
import { Button, Card, SectionHeading, Avatar, Badge } from "../../components/ui";
import { Section, SubjectMarquee, StatGrid, TutorCard, CtaBand } from "../../components/marketing/blocks";
import { useAsync } from "../../hooks/useAsync";
import { listTutors } from "../../lib/api/profiles";
import { FALLBACK_TUTORS, STATS, HOW_IT_WORKS, SERVICES, TESTIMONIALS } from "../../lib/content";
import { usePageMeta } from "../../hooks/usePageMeta";

export default function Home() {
  usePageMeta({
    title: "Elevate — Tutoring, mentoring and a classroom in one place",
    description:
      "GCSE, A-Level and IB tutoring in Maths, Physics, Economics and Biology. Book a tutor, join the live video classroom and message them between sessions.",
  });

  const { data: tutors } = useAsync(listTutors, [], { timeoutMs: 6000 });
  const tutorList = tutors?.length ? tutors : FALLBACK_TUTORS;

  return (
    <>
      <Hero tutors={tutorList} />
      <SubjectMarquee />
      <Platform />
      <Steps />
      <TutorsPreview tutors={tutorList} />
      <Proof />
      <CtaBand />
    </>
  );
}

/* -------------------------------------------------------------------------- */

function Hero({ tutors }) {
  return (
    <section className="relative pt-28 pb-16 md:pt-36 md:pb-24 overflow-hidden">
      <div className="aurora" />
      <div className="container-page relative">
        <div className="grid lg:grid-cols-[1.05fr_0.95fr] gap-12 lg:gap-16 items-center">
          <div className="animate-[fade-up_0.7s_var(--ease-out-quint)]">
            <span className="eyebrow">
              <span className="size-1.5 rounded-full bg-brand-600 animate-pulse" />
              Now taking students for the new term
            </span>

            <h1 className="text-[clamp(2.4rem,6vw,4.2rem)] mt-6 mb-5">
              Better grades start with
              <span className="text-brand-600"> better teaching.</span>
            </h1>

            <p className="text-[16px] md:text-[17px] text-ink-500 leading-relaxed max-w-lg mb-8">
              One-to-one GCSE, A-Level and IB tutoring in Maths, Physics, Economics and Biology — with the booking,
              the live classroom and your tutor's inbox all in the same place. No Zoom links, no chasing.
            </p>

            <div className="flex flex-col sm:flex-row gap-3 mb-10">
              <Button to="/signup" size="lg">
                Start learning <ArrowRight size={17} />
              </Button>
              <Button to="/how-it-works" size="lg" variant="outline">
                See how it works
              </Button>
            </div>

            <div className="flex items-center gap-4 mb-10">
              <div className="flex">
                {tutors.slice(0, 3).map((t, i) => (
                  <Avatar
                    key={t.id}
                    name={t.full_name}
                    src={t.avatar_url}
                    size="md"
                    ring
                    className={i > 0 ? "-ml-3" : ""}
                  />
                ))}
              </div>
              <div className="text-[13px]">
                <div className="flex gap-0.5 mb-0.5">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} size={13} className="fill-amber-400 text-amber-400" />
                  ))}
                </div>
                <p className="text-ink-500">
                  <strong className="text-ink-900">4.9 average</strong> from 500+ students taught
                </p>
              </div>
            </div>

            <StatGrid stats={STATS} className="max-w-lg border-t border-line pt-8" />
          </div>

          <ClassroomPreview tutors={tutors} />
        </div>
      </div>
    </section>
  );
}

/**
 * A static mock of the live classroom. Showing the actual product beats any
 * stock photograph — a visitor can see exactly what they're buying.
 */
function ClassroomPreview({ tutors }) {
  const tutor = tutors[0] || {};
  return (
    <div className="relative animate-[fade-up_0.9s_var(--ease-out-quint)_0.15s_both]">
      <div className="absolute -inset-4 bg-gradient-to-tr from-brand-600/12 to-transparent rounded-[var(--radius-2xl)] blur-2xl" />

      <div className="relative bg-ink-900 rounded-[var(--radius-xl)] p-3 shadow-[var(--shadow-lg)]">
        {/* Window chrome */}
        <div className="flex items-center gap-1.5 px-2 pb-3">
          <span className="size-2.5 rounded-full bg-red-400/70" />
          <span className="size-2.5 rounded-full bg-amber-400/70" />
          <span className="size-2.5 rounded-full bg-emerald-400/70" />
          <span className="ml-3 text-[11px] text-ink-500 font-semibold">A-Level Maths · Integration by parts</span>
          <Badge tone="danger" size="sm" className="ml-auto bg-red-500/15 border-red-500/25 text-red-300">
            <span className="size-1.5 rounded-full bg-red-400 animate-pulse" /> LIVE
          </Badge>
        </div>

        {/* Tutor video tile */}
        <div className="relative aspect-[4/3] rounded-[var(--radius-md)] bg-gradient-to-br from-brand-800 via-ink-800 to-ink-900 overflow-hidden grid place-items-center">
          <div className="absolute inset-0 grid-texture opacity-40" />
          <div className="relative text-center">
            <Avatar name={tutor.full_name || "Fahd"} src={tutor.avatar_url} size="2xl" className="animate-[float_5s_ease-in-out_infinite]" />
            <p className="text-white font-display font-extrabold mt-3">{tutor.full_name || "Fahd"}</p>
            <p className="text-ink-400 text-xs">Sharing screen · 42:18</p>
          </div>

          {/* Student picture-in-picture */}
          <div className="absolute bottom-3 right-3 w-24 aspect-[4/3] rounded-lg bg-ink-800 border border-ink-700 grid place-items-center">
            <span className="text-[10px] text-ink-400 font-semibold">You</span>
          </div>
        </div>

        {/* Call controls */}
        <div className="flex items-center justify-center gap-2 pt-3">
          {[Mic, Video, MonitorUp].map((Icon, i) => (
            <span key={i} className="size-9 rounded-full bg-ink-800 grid place-items-center text-ink-300">
              <Icon size={15} />
            </span>
          ))}
          <span className="size-9 rounded-full bg-red-500 grid place-items-center text-white">
            <PhoneOff size={15} />
          </span>
        </div>
      </div>

      {/* Floating chat proof-point */}
      <div className="absolute -bottom-5 -left-4 sm:-left-8 bg-surface rounded-[var(--radius-lg)] shadow-[var(--shadow-lg)] border border-line p-3.5 w-60 animate-[float_6s_ease-in-out_infinite_1s]">
        <div className="flex items-center gap-2 mb-2">
          <Avatar name={tutor.full_name || "Fahd"} src={tutor.avatar_url} size="xs" />
          <span className="text-[11px] font-bold">{tutor.full_name || "Fahd"}</span>
          <span className="text-[10px] text-ink-400 ml-auto">now</span>
        </div>
        <p className="text-[12px] text-ink-600 leading-relaxed">
          Sent you the past-paper questions on integration — try Q4 before Thursday 👍
        </p>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */

const PLATFORM_FEATURES = [
  {
    icon: CalendarCheck,
    title: "Book against real availability",
    body: "See your tutor's actual free slots and claim one. It's held the moment you book — no double bookings, no email tennis.",
  },
  {
    icon: Video,
    title: "A classroom, not a meeting link",
    body: "HD video, screen sharing and a shared whiteboard open right inside Elevate. Works in any browser, on any device.",
  },
  {
    icon: MessageSquare,
    title: "Your tutor, between sessions",
    body: "Stuck on question 7 at 9pm? Message your tutor directly. Most replies land in under two hours.",
  },
  {
    icon: NotebookPen,
    title: "Every session written up",
    body: "What you covered, what to practise and where you're up to — recorded after each lesson so nothing gets lost.",
  },
];

function Platform() {
  return (
    <Section tone="white">
      <SectionHeading
        eyebrow={<><Sparkles size={13} /> The platform</>}
        title="Everything the lesson needs, in one place"
        description="Most tutoring is a spreadsheet, a WhatsApp thread and a Zoom link held together with hope. We built the alternative."
        align="center"
        className="mb-14"
      />

      <div className="grid sm:grid-cols-2 gap-5">
        {PLATFORM_FEATURES.map((f, i) => (
          <Card key={f.title} className="flex gap-4" style={{ animationDelay: `${i * 60}ms` }}>
            <span className="size-11 shrink-0 rounded-[var(--radius-md)] bg-brand-50 text-brand-600 grid place-items-center">
              <f.icon size={20} />
            </span>
            <div>
              <h3 className="font-display text-base font-extrabold tracking-tight mb-1.5">{f.title}</h3>
              <p className="text-[13px] text-ink-500 leading-relaxed">{f.body}</p>
            </div>
          </Card>
        ))}
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-5">
        {SERVICES.map((s) => (
          <Card key={s.id} as={Link} to={s.href} interactive padded={false} className="p-5 flex flex-col gap-2.5">
            <span className={`size-10 rounded-[var(--radius-md)] ${s.tint} grid place-items-center text-lg`}>
              {s.icon}
            </span>
            <h3 className="font-display text-[15px] font-extrabold tracking-tight">{s.title}</h3>
            <p className="text-[13px] text-ink-500 leading-relaxed">{s.description}</p>
          </Card>
        ))}
      </div>
    </Section>
  );
}

/* -------------------------------------------------------------------------- */

function Steps() {
  return (
    <Section tone="dark" className="grid-texture">
      <div className="grid lg:grid-cols-[0.9fr_1.1fr] gap-12 lg:gap-20">
        <SectionHeading
          dark
          eyebrow="How it works"
          title="From signing up to your first lesson in a day"
          description="No consultation calls, no sales pitch. Book, join, learn."
        />
        <div className="space-y-8">
          {HOW_IT_WORKS.map((step) => (
            <div key={step.step} className="flex gap-5 border-t border-ink-800 pt-6">
              <span className="font-display font-extrabold text-brand-400 text-sm shrink-0 pt-1">{step.step}</span>
              <div>
                <h3 className="text-white text-lg mb-1.5">{step.title}</h3>
                <p className="text-[14px] text-ink-400 leading-relaxed">{step.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </Section>
  );
}

/* -------------------------------------------------------------------------- */

function TutorsPreview({ tutors }) {
  return (
    <Section>
      <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
        <SectionHeading
          eyebrow="Who you'll learn with"
          title="Two tutors. Not a marketplace."
          description="You get the same person every week — someone who knows your board, your gaps and how you learn."
        />
        <Button to="/tutors" variant="outline" size="sm">
          All tutors <ArrowRight size={14} />
        </Button>
      </div>

      <div className="grid md:grid-cols-2 gap-5">
        {tutors.slice(0, 2).map((t) => (
          <TutorCard key={t.id} tutor={t} />
        ))}
      </div>

      <Card className="mt-5 flex flex-col sm:flex-row items-start sm:items-center gap-4 bg-brand-50/60 border-brand-100">
        <ShieldCheck size={22} className="text-brand-600 shrink-0" />
        <p className="text-[13px] text-ink-600 leading-relaxed flex-1">
          <strong className="text-ink-900">Not sure it's the right fit?</strong> If your first session doesn't click,
          tell us and we'll move you to the other tutor and refund the credit. Fit matters more than anything else in
          tutoring.
        </p>
        <Button to="/signup" size="sm" variant="soft" className="shrink-0">
          Try a session
        </Button>
      </Card>
    </Section>
  );
}

/* -------------------------------------------------------------------------- */

function Proof() {
  const featured = TESTIMONIALS.slice(0, 6);
  return (
    <Section tone="white">
      <SectionHeading
        eyebrow="Results"
        title="Real students. Real outcomes."
        description="Grade jumps, university offers and internships — from students who started exactly where you are."
        align="center"
        className="mb-12"
      />

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {featured.map((t) => (
          <Card key={t.name} className="flex flex-col gap-3">
            <div className="flex gap-0.5">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} size={13} className="fill-amber-400 text-amber-400" />
              ))}
            </div>
            <p className="text-[13.5px] text-ink-700 leading-relaxed flex-1">"{t.quote}"</p>
            <div className="flex items-center justify-between gap-3 pt-1">
              <span className="text-[12px] font-bold">{t.name}</span>
              <Badge tone={t.kind === "career" ? "success" : t.kind === "university" ? "warning" : "brand"} size="sm">
                {t.outcome}
              </Badge>
            </div>
          </Card>
        ))}
      </div>

      <div className="text-center mt-10">
        <Button to="/results" variant="outline">
          Read all results <ArrowRight size={15} />
        </Button>
      </div>
    </Section>
  );
}
