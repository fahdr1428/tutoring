import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { addDays, startOfDay, isSameDay, format } from "date-fns";
import { Check, ChevronLeft, ChevronRight, Ticket, CalendarCheck, Globe, Star } from "lucide-react";
import {
  Button,
  Card,
  Field,
  Select,
  Textarea,
  Avatar,
  Badge,
  Alert,
  Spinner,
  EmptyState,
  useToast,
} from "../../components/ui";
import { PageHeader } from "../../components/app/shared";
import { useAsync } from "../../hooks/useAsync";
import { useAuth } from "../../lib/auth";
import { useAppData } from "../../hooks/useAppData";
import { listTutors } from "../../lib/api/profiles";
import { getAvailableSlots, bookSession } from "../../lib/api/bookings";
import { money, timeOfDay, longDate, browserTimezone } from "../../lib/format";
import { friendlyError } from "../../lib/supabase";
import { SUBJECTS } from "../../lib/content";
import { usePageMeta } from "../../hooks/usePageMeta";
import { cn } from "../../lib/cn";

const LEVELS = ["GCSE", "A-Level", "IB HL", "IB SL", "Further Maths", "Undergraduate", "Other"];
const DURATIONS = [
  { minutes: 60, label: "60 minutes", note: "Standard lesson · 1 credit" },
  { minutes: 90, label: "90 minutes", note: "Extended lesson · 1 credit" },
];
const DAYS_VISIBLE = 7;

export default function BookSession() {
  usePageMeta({ title: "Book a session — Elevate", noIndex: true });

  const { tutorSlug } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { credits, refreshBilling } = useAppData();
  const { profile } = useAuth();

  const { data: tutors, loading: loadingTutors } = useAsync(listTutors, []);

  const [step, setStep] = useState(0);
  const [tutorId, setTutorId] = useState(null);
  const [details, setDetails] = useState({ subject: "", level: "", goals: "", duration: 60 });
  const [weekStart, setWeekStart] = useState(startOfDay(new Date()));
  const [selectedDay, setSelectedDay] = useState(startOfDay(new Date()));
  const [slot, setSlot] = useState(null);
  const [booking, setBooking] = useState(false);

  // Deep link: /app/book/fahd preselects that tutor and skips step one.
  useEffect(() => {
    if (!tutors?.length) return;
    if (tutorSlug) {
      const match = tutors.find((t) => t.slug === tutorSlug || t.id === tutorSlug);
      if (match) {
        setTutorId(match.id);
        setStep(1);
        return;
      }
    }
    if (tutors.length === 1) setTutorId(tutors[0].id);
  }, [tutors, tutorSlug]);

  const tutor = tutors?.find((t) => t.id === tutorId) || null;

  const {
    data: slots,
    loading: loadingSlots,
    error: slotsError,
  } = useAsync(
    async () => {
      if (!tutorId) return [];
      return getAvailableSlots({
        tutorId,
        from: weekStart,
        to: addDays(weekStart, DAYS_VISIBLE - 1),
        durationMinutes: details.duration,
      });
    },
    [tutorId, weekStart.toISOString(), details.duration],
    { immediate: Boolean(tutorId), initialData: [] },
  );

  const days = useMemo(
    () => Array.from({ length: DAYS_VISIBLE }, (_, i) => addDays(weekStart, i)),
    [weekStart],
  );

  const slotsByDay = useMemo(() => {
    const map = new Map();
    for (const s of slots || []) {
      const key = startOfDay(new Date(s.start)).toDateString();
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(s);
    }
    return map;
  }, [slots]);

  const daySlots = slotsByDay.get(selectedDay.toDateString()) || [];

  const timezone = browserTimezone();
  const tutorTimezone = tutor?.timezone || "Europe/London";
  const timezoneMismatch = timezone !== tutorTimezone;

  const confirm = async () => {
    setBooking(true);
    try {
      const result = await bookSession({
        tutorId,
        startsAt: slot.start,
        subject: details.subject,
        level: details.level,
        goals: details.goals,
        durationMinutes: details.duration,
      });
      await refreshBilling();
      toast.success(
        credits > 0
          ? "Booked. One lesson credit has been used — see it in your sessions."
          : "Session held. Add credits from your billing page to confirm it.",
        { title: "Session booked" },
      );
      navigate(result?.status === "pending_payment" ? "/app/billing" : "/app/sessions");
    } catch (e) {
      const message = friendlyError(e);
      toast.error(message);
      // A taken slot means our list is stale — go back and refresh it.
      if (/taken|double/i.test(message)) {
        setSlot(null);
        setStep(2);
      }
    } finally {
      setBooking(false);
    }
  };

  const steps = ["Choose a tutor", "Session details", "Pick a time", "Confirm"];

  return (
    <div className="max-w-4xl">
      <PageHeader
        title="Book a session"
        description="Pick a tutor, tell them what you're working on, then take a slot from their live calendar."
      />

      {credits === 0 && (
        <Alert tone="warning" title="You have no lesson credits" className="mb-6">
          You can still choose a slot — we'll hold it for you — but it isn't confirmed until you've got a credit.{" "}
          <a href="/app/billing" className="font-bold underline">
            See plans
          </a>
        </Alert>
      )}

      <Stepper steps={steps} current={step} onJump={(i) => i < step && setStep(i)} className="mb-8" />

      {/* ---------------- Step 1: tutor ---------------- */}
      {step === 0 && (
        <div className="space-y-4">
          {loadingTutors ? (
            <div className="flex justify-center py-14">
              <Spinner size={26} />
            </div>
          ) : !tutors?.length ? (
            <EmptyState
              title="No tutors are taking bookings yet"
              description="Tutor profiles need to be published before students can book. If you're the site owner, see DEPLOYMENT.md step 6."
            />
          ) : (
            tutors.map((t) => (
              <Card
                key={t.id}
                interactive
                onClick={() => {
                  setTutorId(t.id);
                  setStep(1);
                }}
                className={cn("flex items-center gap-4", tutorId === t.id && "border-brand-600 ring-1 ring-brand-600/20")}
              >
                <Avatar name={t.full_name} src={t.avatar_url} size="lg" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-display font-extrabold text-base tracking-tight">{t.full_name}</p>
                    {t.badge && (
                      <Badge tone="brand" size="sm">
                        {t.badge}
                      </Badge>
                    )}
                    {t.is_accepting_students === false && (
                      <Badge tone="warning" size="sm">
                        Limited slots
                      </Badge>
                    )}
                  </div>
                  <p className="text-[13px] text-ink-500 mt-0.5">{t.tagline}</p>
                  <div className="flex items-center gap-3 mt-1.5 text-[12px]">
                    {t.rating > 0 && (
                      <span className="inline-flex items-center gap-1 font-bold">
                        <Star size={12} className="fill-amber-400 text-amber-400" />
                        {Number(t.rating).toFixed(1)}
                      </span>
                    )}
                    <span className="font-display font-extrabold text-brand-600">
                      {money(t.hourly_rate_pence)}/hr
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 mt-2.5">
                    {(t.subjects || []).slice(0, 5).map((s) => (
                      <span key={s} className="bg-ink-100 text-ink-600 px-2 py-0.5 rounded text-[11px] font-semibold">
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
                <ChevronRight size={18} className="text-ink-300 shrink-0" />
              </Card>
            ))
          )}
        </div>
      )}

      {/* ---------------- Step 2: details ---------------- */}
      {step === 1 && tutor && (
        <Card className="space-y-5">
          <div className="flex items-center gap-3 pb-5 border-b border-line">
            <Avatar name={tutor.full_name} src={tutor.avatar_url} size="md" />
            <div>
              <p className="font-bold text-[14px]">{tutor.full_name}</p>
              <p className="text-[12.5px] text-ink-500">{tutor.tagline}</p>
            </div>
            <Button variant="ghost" size="sm" className="ml-auto" onClick={() => setStep(0)}>
              Change
            </Button>
          </div>

          <Field label="Subject" required hint="Pick the closest match — you can add detail below.">
            {(props) => (
              <Select
                {...props}
                value={details.subject}
                onChange={(e) => setDetails({ ...details, subject: e.target.value })}
              >
                <option value="">Choose a subject…</option>
                {(tutor.subjects?.length ? tutor.subjects : SUBJECTS.map((s) => s.name)).map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
                <option value="University applications">University applications</option>
                <option value="CV & career coaching">CV &amp; career coaching</option>
              </Select>
            )}
          </Field>

          <Field label="Level" required>
            {(props) => (
              <Select {...props} value={details.level} onChange={(e) => setDetails({ ...details, level: e.target.value })}>
                <option value="">Choose a level…</option>
                {(tutor.levels?.length ? [...tutor.levels, ...LEVELS] : LEVELS)
                  .filter((v, i, a) => a.indexOf(v) === i)
                  .map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
              </Select>
            )}
          </Field>

          <Field label="Session length">
            {() => (
              <div className="grid sm:grid-cols-2 gap-3">
                {DURATIONS.map((d) => (
                  <button
                    key={d.minutes}
                    type="button"
                    onClick={() => setDetails({ ...details, duration: d.minutes })}
                    className={cn(
                      "text-left p-4 rounded-[var(--radius-md)] border transition-colors",
                      details.duration === d.minutes
                        ? "border-brand-600 bg-brand-50/60 ring-1 ring-brand-600/15"
                        : "border-line hover:border-brand-300",
                    )}
                  >
                    <p className="font-bold text-[13.5px]">{d.label}</p>
                    <p className="text-[12px] text-ink-500 mt-0.5">{d.note}</p>
                  </button>
                ))}
              </div>
            )}
          </Field>

          <Field
            label="What do you want to cover?"
            hint="The more specific you are, the better prepared your tutor will be."
          >
            {(props) => (
              <Textarea
                {...props}
                rows={4}
                value={details.goals}
                onChange={(e) => setDetails({ ...details, goals: e.target.value })}
                placeholder="I've got a mock on 12 March covering differentiation and I keep losing marks on the chain rule…"
              />
            )}
          </Field>

          <div className="flex justify-between pt-2">
            <Button variant="outline" onClick={() => setStep(0)}>
              <ChevronLeft size={16} /> Back
            </Button>
            <Button disabled={!details.subject || !details.level} onClick={() => setStep(2)}>
              Pick a time <ChevronRight size={16} />
            </Button>
          </div>
        </Card>
      )}

      {/* ---------------- Step 3: time ---------------- */}
      {step === 2 && tutor && (
        <Card className="space-y-5">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div>
              <p className="font-display font-extrabold text-base tracking-tight">
                {tutor.full_name}'s availability
              </p>
              <p className="text-[12.5px] text-ink-500 mt-0.5">
                {details.subject} · {details.level} · {details.duration} minutes
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <Button
                variant="outline"
                size="sm"
                disabled={weekStart <= startOfDay(new Date())}
                onClick={() => setWeekStart(addDays(weekStart, -DAYS_VISIBLE))}
                aria-label="Previous week"
              >
                <ChevronLeft size={15} />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setWeekStart(addDays(weekStart, DAYS_VISIBLE))}
                aria-label="Next week"
              >
                <ChevronRight size={15} />
              </Button>
            </div>
          </div>

          {timezoneMismatch && (
            <Alert tone="info">
              <span className="inline-flex items-center gap-1.5">
                <Globe size={13} /> Times are shown in your timezone ({timezone}). Your tutor is in {tutorTimezone}.
              </span>
            </Alert>
          )}

          {/* Day strip */}
          <div className="grid grid-cols-7 gap-1.5">
            {days.map((day) => {
              const count = (slotsByDay.get(day.toDateString()) || []).length;
              const active = isSameDay(day, selectedDay);
              return (
                <button
                  key={day.toISOString()}
                  onClick={() => setSelectedDay(day)}
                  disabled={count === 0}
                  className={cn(
                    "py-2.5 px-1 rounded-[var(--radius-md)] border text-center transition-colors",
                    active
                      ? "bg-brand-600 border-brand-600 text-white"
                      : count === 0
                        ? "border-line text-ink-300 cursor-not-allowed"
                        : "border-line hover:border-brand-400 text-ink-700",
                  )}
                >
                  <span className="block text-[10px] font-bold uppercase tracking-wide opacity-70">
                    {format(day, "EEE")}
                  </span>
                  <span className="block font-display font-extrabold text-lg leading-tight">{format(day, "d")}</span>
                  <span className={cn("block text-[10px] mt-0.5", active ? "text-white/70" : "text-ink-400")}>
                    {count > 0 ? `${count} free` : "—"}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Slots */}
          <div>
            <p className="text-[12px] font-bold text-ink-500 mb-3">{longDate(selectedDay)}</p>

            {loadingSlots ? (
              <div className="flex justify-center py-10">
                <Spinner />
              </div>
            ) : slotsError ? (
              <Alert tone="error">{slotsError}</Alert>
            ) : daySlots.length === 0 ? (
              <div className="text-center py-10 px-4 border border-dashed border-line rounded-[var(--radius-md)]">
                <p className="text-[13.5px] font-bold mb-1">No free slots on this day</p>
                <p className="text-[12.5px] text-ink-500">
                  Try another day, or look at next week. Evenings and weekends fill up first.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2">
                {daySlots.map((s) => (
                  <button
                    key={s.start}
                    onClick={() => setSlot(s)}
                    className={cn(
                      "h-11 rounded-[var(--radius-md)] border text-[13px] font-bold transition-colors",
                      slot?.start === s.start
                        ? "bg-brand-600 border-brand-600 text-white"
                        : "border-line hover:border-brand-400 hover:bg-brand-50/50",
                    )}
                  >
                    {timeOfDay(s.start)}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-between pt-2">
            <Button variant="outline" onClick={() => setStep(1)}>
              <ChevronLeft size={16} /> Back
            </Button>
            <Button disabled={!slot} onClick={() => setStep(3)}>
              Review booking <ChevronRight size={16} />
            </Button>
          </div>
        </Card>
      )}

      {/* ---------------- Step 4: confirm ---------------- */}
      {step === 3 && tutor && slot && (
        <div className="grid lg:grid-cols-[1fr_320px] gap-5 items-start">
          <Card className="space-y-5">
            <h2 className="font-display text-lg font-extrabold tracking-tight">Check the details</h2>

            <dl className="divide-y divide-line">
              {[
                ["Tutor", tutor.full_name],
                ["Subject", details.subject],
                ["Level", details.level],
                ["Date", longDate(slot.start)],
                ["Time", `${timeOfDay(slot.start)} – ${timeOfDay(slot.end)}`],
                ["Length", `${details.duration} minutes`],
                ["Your timezone", timezone],
              ].map(([label, value]) => (
                <div key={label} className="flex justify-between gap-4 py-3">
                  <dt className="text-[13px] text-ink-500">{label}</dt>
                  <dd className="text-[13px] font-bold text-right">{value}</dd>
                </div>
              ))}
            </dl>

            {details.goals && (
              <div className="bg-ink-50 rounded-[var(--radius-md)] p-4">
                <p className="text-[11px] font-extrabold uppercase tracking-wide text-ink-500 mb-1.5">
                  What you want to cover
                </p>
                <p className="text-[13px] text-ink-600 leading-relaxed whitespace-pre-wrap">{details.goals}</p>
              </div>
            )}

            <div className="flex justify-between pt-2">
              <Button variant="outline" onClick={() => setStep(2)}>
                <ChevronLeft size={16} /> Change time
              </Button>
              <Button onClick={confirm} loading={booking} size="lg">
                <CalendarCheck size={17} /> Confirm booking
              </Button>
            </div>
          </Card>

          <Card className="space-y-4 lg:sticky lg:top-24">
            <div className="flex items-center gap-2.5">
              <Ticket size={18} className="text-brand-600" />
              <p className="font-bold text-[14px]">Payment</p>
            </div>

            {credits > 0 ? (
              <>
                <p className="text-[13px] text-ink-600 leading-relaxed">
                  This session uses <strong>1 lesson credit</strong>. You have {credits} — you'll have {credits - 1}{" "}
                  afterwards.
                </p>
                <div className="flex items-center gap-2 text-[12.5px] text-success font-semibold">
                  <Check size={15} /> Nothing more to pay
                </div>
              </>
            ) : (
              <>
                <p className="text-[13px] text-ink-600 leading-relaxed">
                  You don't have any credits yet. We'll hold this slot, but it isn't confirmed until you've got one.
                </p>
                <Button to="/app/billing" variant="soft" fullWidth size="sm">
                  Choose a plan
                </Button>
              </>
            )}

            <div className="border-t border-line pt-4 space-y-2 text-[12px] text-ink-500 leading-relaxed">
              <p>
                <strong className="text-ink-900">Free cancellation</strong> up to 24 hours before the start — the credit
                comes straight back.
              </p>
              <p>You'll be able to join the classroom from ten minutes before it begins.</p>
              {profile?.timezone && profile.timezone !== timezone && (
                <p className="text-warning">
                  Your profile says {profile.timezone} but this browser is in {timezone}. Update it in Settings if
                  that's wrong.
                </p>
              )}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */

function Stepper({ steps, current, onJump, className }) {
  return (
    <ol className={cn("flex items-center gap-2 overflow-x-auto scroll-thin pb-1", className)}>
      {steps.map((label, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <li key={label} className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => onJump?.(i)}
              disabled={i >= current}
              className={cn(
                "flex items-center gap-2 px-3 py-1.5 rounded-full text-[12.5px] font-bold transition-colors",
                active && "bg-brand-600 text-white",
                done && "bg-brand-50 text-brand-700 hover:bg-brand-100 cursor-pointer",
                !active && !done && "text-ink-400",
              )}
            >
              <span
                className={cn(
                  "size-5 rounded-full grid place-items-center text-[10px] font-extrabold",
                  active ? "bg-white/25" : done ? "bg-brand-600 text-white" : "bg-ink-200 text-ink-500",
                )}
              >
                {done ? <Check size={11} /> : i + 1}
              </span>
              <span className="hidden sm:inline">{label}</span>
            </button>
            {i < steps.length - 1 && <span className="w-4 h-px bg-line" />}
          </li>
        );
      })}
    </ol>
  );
}
