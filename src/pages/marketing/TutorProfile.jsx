import { useParams, Link } from "react-router-dom";
import { Star, MessageSquare, Calendar, GraduationCap, Clock } from "lucide-react";
import { Button, Card, Avatar, Badge, LoadingPane, EmptyState } from "../../components/ui";
import { Section, CtaBand } from "../../components/marketing/blocks";
import { useAsync } from "../../hooks/useAsync";
import { getTutorBySlug } from "../../lib/api/profiles";
import { FALLBACK_TUTORS } from "../../lib/content";
import { money } from "../../lib/format";
import { usePageMeta } from "../../hooks/usePageMeta";
import { useAuth } from "../../lib/auth";

export default function TutorProfile() {
  const { slug } = useParams();
  const { user } = useAuth();
  const { data, loading } = useAsync(() => getTutorBySlug(slug), [slug], { timeoutMs: 6000 });

  const tutor = data || FALLBACK_TUTORS.find((t) => t.slug === slug);

  usePageMeta({
    title: tutor ? `${tutor.full_name} — Elevate tutor` : "Tutor — Elevate",
    description: tutor?.bio?.slice(0, 155),
  });

  if (loading && !tutor) return <LoadingPane className="min-h-[70vh]" label="Loading tutor…" />;

  if (!tutor) {
    return (
      <Section className="pt-32">
        <EmptyState
          icon={GraduationCap}
          title="We couldn't find that tutor"
          description="They may no longer be taking students. Have a look at who's currently available."
          action={
            <Button to="/tutors" variant="soft">
              See all tutors
            </Button>
          }
        />
      </Section>
    );
  }

  const stats = [
    { icon: "🎯", label: "Sessions taught", value: `${tutor.sessions_taught || 0}+` },
    { icon: "⭐", label: "Average rating", value: tutor.rating ? Number(tutor.rating).toFixed(1) : "New" },
    { icon: "📅", label: "Years tutoring", value: `${tutor.years_experience || 1}+` },
    { icon: "🧑‍🎓", label: "Students helped", value: `${tutor.students_taught || 0}+` },
  ];

  return (
    <>
      <section className="relative pt-28 pb-10 md:pt-36 overflow-hidden">
        <div className="aurora" />
        <div className="container-page relative">
          <Link to="/tutors" className="text-[13px] font-semibold text-ink-500 hover:text-ink-900">
            ← All tutors
          </Link>

          <div className="grid lg:grid-cols-[1.2fr_0.8fr] gap-12 mt-6 items-start">
            <div>
              <div className="flex items-start gap-5 mb-7">
                <Avatar name={tutor.full_name} src={tutor.avatar_url} size="2xl" />
                <div className="pt-1">
                  <div className="flex items-center gap-2.5 flex-wrap mb-1.5">
                    <h1 className="text-[clamp(1.9rem,4vw,2.6rem)]">{tutor.full_name}</h1>
                    {tutor.badge && <Badge tone="brand">{tutor.badge}</Badge>}
                  </div>
                  <p className="text-[15px] text-ink-500">{tutor.tagline || tutor.headline}</p>
                  <div className="flex items-center gap-4 mt-3">
                    <span className="font-display font-extrabold text-2xl text-brand-600">
                      {money(tutor.hourly_rate_pence)}
                      <span className="text-sm text-ink-500 font-sans font-semibold">/hr</span>
                    </span>
                    {tutor.rating > 0 && (
                      <span className="inline-flex items-center gap-1.5 text-[13px] font-bold">
                        <Star size={14} className="fill-amber-400 text-amber-400" />
                        {Number(tutor.rating).toFixed(1)}
                        <span className="text-ink-400 font-medium">({tutor.review_count} reviews)</span>
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {tutor.bio && <p className="text-[15px] text-ink-600 leading-[1.85] mb-6">{tutor.bio}</p>}

              {tutor.approach && (
                <div className="bg-surface border-l-[3px] border-brand-600 rounded-r-[var(--radius-md)] p-5 mb-8">
                  <p className="text-[10px] font-extrabold uppercase tracking-[0.1em] text-brand-600 mb-2">
                    Teaching approach
                  </p>
                  <p className="text-[13.5px] text-ink-600 leading-relaxed">{tutor.approach}</p>
                </div>
              )}

              <div className="space-y-6">
                <TagRow title="Subjects" items={tutor.subjects} tone="brand" />
                <TagRow title="Levels" items={tutor.levels} />
                <TagRow
                  title="Exam boards"
                  items={tutor.exam_boards?.length ? tutor.exam_boards : ["AQA", "Edexcel", "OCR", "IB HL/SL"]}
                />
                {tutor.qualifications?.length > 0 && <TagRow title="Qualifications" items={tutor.qualifications} />}
              </div>

              <div className="flex flex-wrap gap-3 mt-9">
                <Button to={user ? `/app/book/${tutor.slug || tutor.id}` : "/signup"} size="lg">
                  <Calendar size={17} /> Book with {tutor.full_name.split(" ")[0]}
                </Button>
                <Button to={user ? "/app/messages" : "/signup"} size="lg" variant="outline">
                  <MessageSquare size={17} /> Message first
                </Button>
              </div>
            </div>

            <div className="lg:sticky lg:top-24 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                {stats.map((s) => (
                  <Card key={s.label} className="text-center py-6">
                    <div className="text-xl mb-2">{s.icon}</div>
                    <div className="font-display font-extrabold text-2xl tracking-[-0.04em] text-brand-600">
                      {s.value}
                    </div>
                    <div className="text-[11px] text-ink-500 mt-1">{s.label}</div>
                  </Card>
                ))}
              </div>

              <Card className="bg-ink-900 text-white border-ink-900">
                <p className="text-[10px] font-extrabold uppercase tracking-[0.1em] text-ink-500 mb-3">
                  What's included
                </p>
                <ul className="space-y-2.5 text-[13px] text-ink-300">
                  {[
                    "60-minute one-to-one session",
                    "Live video classroom with screen share",
                    "Written session notes and homework",
                    "Direct messaging between lessons",
                    "Free cancellation up to 24 hours before",
                  ].map((item) => (
                    <li key={item} className="flex gap-2.5">
                      <span className="text-brand-400">✓</span>
                      {item}
                    </li>
                  ))}
                </ul>
              </Card>

              {tutor.is_accepting_students === false ? (
                <Card className="bg-warning-soft border-amber-200 flex gap-3">
                  <Clock size={18} className="text-warning shrink-0 mt-0.5" />
                  <p className="text-[13px] text-ink-600 leading-relaxed">
                    {tutor.full_name.split(" ")[0]} is fully booked at the moment. Join the waiting list and we'll be in
                    touch as soon as a slot opens.
                  </p>
                </Card>
              ) : (
                <Card className="flex gap-3 bg-success-soft border-emerald-200">
                  <span className="size-2 rounded-full bg-success mt-1.5 shrink-0 animate-pulse" />
                  <p className="text-[13px] text-ink-600 leading-relaxed">
                    <strong className="text-ink-900">Taking new students.</strong> Slots usually open in the evenings
                    and at weekends — check the live calendar when you book.
                  </p>
                </Card>
              )}
            </div>
          </div>
        </div>
      </section>

      <CtaBand
        title={`Learn with ${tutor.full_name.split(" ")[0]}`}
        description="Create an account, see the real calendar and take a slot that fits around school."
        primary={{ label: "Get started", to: "/signup" }}
        secondary={{ label: "Compare plans", to: "/pricing" }}
      />
    </>
  );
}

function TagRow({ title, items, tone }) {
  if (!items?.length) return null;
  return (
    <div>
      <p className="text-[10px] font-extrabold uppercase tracking-[0.1em] text-ink-500 mb-2.5">{title}</p>
      <div className="flex flex-wrap gap-2">
        {items.map((item) => (
          <span
            key={item}
            className={
              tone === "brand"
                ? "bg-brand-50 text-brand-700 px-3 py-1.5 rounded-md text-[12px] font-semibold"
                : "bg-surface border border-line px-3 py-1.5 rounded-md text-[12px] font-medium"
            }
          >
            {item}
          </span>
        ))}
      </div>
    </div>
  );
}
