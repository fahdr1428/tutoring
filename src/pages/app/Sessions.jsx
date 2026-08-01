import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CalendarDays, CalendarPlus, History, XCircle, Star } from "lucide-react";
import {
  Button,
  Modal,
  Tabs,
  SkeletonList,
  EmptyState,
  Alert,
  Field,
  Textarea,
  Input,
  useToast,
} from "../../components/ui";
import { PageHeader, SessionCard } from "../../components/app/shared";
import { useAsync } from "../../hooks/useAsync";
import { useAuth } from "../../lib/auth";
import { useAppData } from "../../hooks/useAppData";
import { listMyBookings, cancelBooking, saveSessionNotes, getSessionNotes } from "../../lib/api/bookings";
import { openConversation } from "../../lib/api/messages";
import { submitReview, getReviewForBooking } from "../../lib/api/engagement";
import { friendlyError } from "../../lib/supabase";
import { sessionWhen, joinWindow } from "../../lib/format";
import { usePageMeta } from "../../hooks/usePageMeta";
import { cn } from "../../lib/cn";

export default function Sessions() {
  usePageMeta({ title: "My sessions — Elevate", noIndex: true });

  const { profile, isTutor } = useAuth();
  const { refreshBilling } = useAppData();
  const toast = useToast();
  const navigate = useNavigate();

  const { data: bookings, loading, error, reload } = useAsync(() => listMyBookings(), []);
  const [tab, setTab] = useState("upcoming");
  const [cancelling, setCancelling] = useState(null);
  const [cancelBusy, setCancelBusy] = useState(false);
  const [notesFor, setNotesFor] = useState(null);
  const [reviewFor, setReviewFor] = useState(null);

  const groups = useMemo(() => {
    const list = bookings || [];
    const now = Date.now();
    return {
      upcoming: list
        .filter(
          (b) =>
            ["upcoming", "confirmed", "in_progress", "pending_payment"].includes(b.status) &&
            new Date(b.ends_at || b.starts_at).getTime() > now - 15 * 60_000,
        )
        .sort((a, b) => new Date(a.starts_at) - new Date(b.starts_at)),
      past: list
        .filter(
          (b) =>
            b.status === "completed" ||
            b.status === "no_show" ||
            (["upcoming", "confirmed", "in_progress"].includes(b.status) &&
              new Date(b.ends_at || b.starts_at).getTime() <= now - 15 * 60_000),
        )
        .sort((a, b) => new Date(b.starts_at) - new Date(a.starts_at)),
      cancelled: list
        .filter((b) => b.status === "cancelled")
        .sort((a, b) => new Date(b.starts_at) - new Date(a.starts_at)),
    };
  }, [bookings]);

  const doCancel = async () => {
    setCancelBusy(true);
    try {
      await cancelBooking(cancelling.id, cancelling.reason);
      const refunded = !isTutor && joinWindow(cancelling).minutesUntil > 24 * 60;
      toast.success(
        refunded || isTutor
          ? "Session cancelled and the lesson credit has been returned."
          : "Session cancelled. As it was inside 24 hours, the credit has been used.",
      );
      setCancelling(null);
      reload();
      refreshBilling();
    } catch (e) {
      toast.error(friendlyError(e));
    } finally {
      setCancelBusy(false);
    }
  };

  const messagePerson = async (booking) => {
    try {
      const id = await openConversation({ studentId: booking.student_id, tutorId: booking.tutor_id });
      navigate(`/app/messages/${id}`);
    } catch (e) {
      toast.error(friendlyError(e));
    }
  };

  const openNotes = (booking) => (isTutor ? setNotesFor(booking) : setReviewFor(booking));

  const current = groups[tab];

  return (
    <div className="max-w-4xl">
      <PageHeader
        title={isTutor ? "Your schedule" : "My sessions"}
        description={
          isTutor
            ? "Everything students have booked with you. Join from ten minutes before the start."
            : "Every lesson you've booked. Join from ten minutes before, or cancel free up to 24 hours ahead."
        }
        actions={
          !isTutor && (
            <Button to="/app/book">
              <CalendarPlus size={16} /> Book a session
            </Button>
          )
        }
      />

      {error && (
        <Alert tone="error" className="mb-5">
          {error}
        </Alert>
      )}

      <Tabs
        value={tab}
        onChange={setTab}
        className="mb-5"
        tabs={[
          { id: "upcoming", label: "Upcoming", icon: CalendarDays, count: groups.upcoming.length },
          { id: "past", label: "Past", icon: History, count: groups.past.length },
          { id: "cancelled", label: "Cancelled", icon: XCircle, count: groups.cancelled.length },
        ]}
      />

      {loading ? (
        <SkeletonList rows={3} />
      ) : current.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title={EMPTY_COPY[tab].title(isTutor)}
          description={EMPTY_COPY[tab].description(isTutor)}
          action={
            tab === "upcoming" &&
            (isTutor ? (
              <Button to="/app/availability" variant="soft">
                Set your availability
              </Button>
            ) : (
              <Button to="/app/book" variant="soft">
                Book a session
              </Button>
            ))
          }
        />
      ) : (
        <div className="flex flex-col gap-3">
          {current.map((b) => (
            <SessionCard
              key={b.id}
              booking={b}
              isTutor={isTutor}
              onMessage={messagePerson}
              onCancel={tab === "upcoming" ? (bk) => setCancelling({ ...bk, reason: "" }) : undefined}
              onNotes={tab === "past" ? openNotes : undefined}
            />
          ))}
        </div>
      )}

      {/* --- Cancel --- */}
      <Modal
        open={Boolean(cancelling)}
        onClose={() => setCancelling(null)}
        title="Cancel this session?"
        description={cancelling ? `${cancelling.subject} · ${sessionWhen(cancelling.starts_at)}` : ""}
        size="md"
        footer={
          <>
            <Button variant="outline" onClick={() => setCancelling(null)}>
              Keep it
            </Button>
            <Button variant="danger" onClick={doCancel} loading={cancelBusy}>
              Cancel session
            </Button>
          </>
        }
      >
        {cancelling && (
          <div className="space-y-4">
            <Alert tone={refundable(cancelling, isTutor) ? "success" : "warning"}>
              {refundable(cancelling, isTutor)
                ? "This is more than 24 hours away, so the lesson credit goes straight back into your balance."
                : "This is within 24 hours of the start. Your tutor has already reserved and prepared for the time, so the credit will be used."}
            </Alert>
            <Field label="Reason (optional)" hint="Helpful for your tutor, and never held against you.">
              {(props) => (
                <Textarea
                  {...props}
                  rows={3}
                  value={cancelling.reason}
                  onChange={(e) => setCancelling({ ...cancelling, reason: e.target.value })}
                  placeholder="Something's come up at school…"
                />
              )}
            </Field>
          </div>
        )}
      </Modal>

      {/* --- Tutor: write up the session --- */}
      <SessionNotesModal booking={notesFor} tutorId={profile?.id} onClose={() => setNotesFor(null)} />

      {/* --- Student: read notes and leave a review --- */}
      <ReviewModal booking={reviewFor} studentId={profile?.id} onClose={() => setReviewFor(null)} />
    </div>
  );
}

const EMPTY_COPY = {
  upcoming: {
    title: (isTutor) => (isTutor ? "Nothing booked yet" : "No upcoming sessions"),
    description: (isTutor) =>
      isTutor
        ? "When a student books you, the session appears here with a Join button."
        : "Book a lesson and it'll show up here. You can join it straight from this page.",
  },
  past: {
    title: () => "No past sessions yet",
    description: () => "Once a session finishes it moves here, along with the notes written up afterwards.",
  },
  cancelled: {
    title: () => "Nothing cancelled",
    description: () => "Cancelled sessions are kept here so there's always a record of what happened.",
  },
};

const refundable = (booking, isTutor) => isTutor || joinWindow(booking).minutesUntil > 24 * 60;

/* -------------------------------------------------------------------------- */

function SessionNotesModal({ booking, tutorId, onClose }) {
  const toast = useToast();
  const [form, setForm] = useState({ summary: "", homework: "", topics: "", confidence: 3 });
  const [busy, setBusy] = useState(false);

  const { loading } = useAsync(
    async () => {
      if (!booking) return null;
      const existing = await getSessionNotes(booking.id);
      setForm({
        summary: existing?.summary || "",
        homework: existing?.homework || "",
        topics: (existing?.topics || []).join(", "),
        confidence: existing?.confidence || 3,
      });
      return existing;
    },
    [booking?.id],
    { immediate: Boolean(booking) },
  );

  const save = async () => {
    setBusy(true);
    try {
      await saveSessionNotes({
        bookingId: booking.id,
        tutorId,
        summary: form.summary,
        homework: form.homework,
        topics: form.topics
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        confidence: Number(form.confidence),
      });
      toast.success("Session notes saved — your student can see them now.");
      onClose();
    } catch (e) {
      toast.error(friendlyError(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={Boolean(booking)}
      onClose={onClose}
      title="Session notes"
      description={booking ? `${booking.subject} with ${booking.student?.full_name}` : ""}
      size="lg"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
          <Button onClick={save} loading={busy || loading}>
            Save notes
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="What did you cover?" required>
          {(props) => (
            <Textarea
              {...props}
              rows={4}
              value={form.summary}
              onChange={(e) => setForm({ ...form, summary: e.target.value })}
              placeholder="Worked through integration by parts, focusing on choosing u and dv…"
            />
          )}
        </Field>
        <Field label="Homework set" hint="What should they do before the next session?">
          {(props) => (
            <Textarea
              {...props}
              rows={3}
              value={form.homework}
              onChange={(e) => setForm({ ...form, homework: e.target.value })}
              placeholder="Exercise 6C, questions 1–8. Try Q9 if you have time."
            />
          )}
        </Field>
        <Field label="Topics" hint="Comma separated — these build the student's progress record.">
          {(props) => (
            <Input
              {...props}
              value={form.topics}
              onChange={(e) => setForm({ ...form, topics: e.target.value })}
              placeholder="Integration, By parts, Definite integrals"
            />
          )}
        </Field>
        <Field label="How confident did they look?" hint="Only you and the student see this.">
          {() => (
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setForm({ ...form, confidence: n })}
                  className={cn(
                    "flex-1 h-11 rounded-[var(--radius-md)] border text-sm font-bold transition-colors",
                    Number(form.confidence) === n
                      ? "bg-brand-600 border-brand-600 text-white"
                      : "border-line text-ink-500 hover:border-brand-300",
                  )}
                >
                  {n}
                </button>
              ))}
            </div>
          )}
        </Field>
      </div>
    </Modal>
  );
}

/* -------------------------------------------------------------------------- */

function ReviewModal({ booking, studentId, onClose }) {
  const toast = useToast();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [outcome, setOutcome] = useState("");
  const [busy, setBusy] = useState(false);

  const { data: notes } = useAsync(async () => (booking ? getSessionNotes(booking.id) : null), [booking?.id], {
    immediate: Boolean(booking),
  });

  const { data: existingReview } = useAsync(
    async () => {
      if (!booking) return null;
      const r = await getReviewForBooking(booking.id);
      if (r) {
        setRating(r.rating);
        setComment(r.comment || "");
        setOutcome(r.outcome || "");
      }
      return r;
    },
    [booking?.id],
    { immediate: Boolean(booking) },
  );

  const save = async () => {
    setBusy(true);
    try {
      await submitReview({
        bookingId: booking.id,
        studentId,
        tutorId: booking.tutor_id,
        rating,
        comment,
        outcome,
      });
      toast.success("Thanks — your feedback has been sent to your tutor.");
      onClose();
    } catch (e) {
      toast.error(friendlyError(e));
    } finally {
      setBusy(false);
    }
  };

  const canReview = booking?.status === "completed";

  return (
    <Modal
      open={Boolean(booking)}
      onClose={onClose}
      title="Session summary"
      description={booking ? `${booking.subject} with ${booking.tutor?.full_name}` : ""}
      size="lg"
      footer={
        canReview ? (
          <>
            <Button variant="outline" onClick={onClose}>
              Close
            </Button>
            <Button onClick={save} loading={busy}>
              {existingReview ? "Update review" : "Submit review"}
            </Button>
          </>
        ) : (
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
        )
      }
    >
      <div className="space-y-6">
        <section>
          <h3 className="font-display font-extrabold text-sm tracking-tight mb-2.5">What you covered</h3>
          {notes?.summary ? (
            <p className="text-[13.5px] text-ink-600 leading-relaxed whitespace-pre-wrap">{notes.summary}</p>
          ) : (
            <p className="text-[13px] text-ink-400">
              Your tutor hasn't written this session up yet. It usually appears within a day.
            </p>
          )}
          {notes?.homework && (
            <div className="mt-4 bg-brand-50/70 border border-brand-100 rounded-[var(--radius-md)] p-4">
              <p className="text-[11px] font-extrabold uppercase tracking-wide text-brand-700 mb-1.5">Homework</p>
              <p className="text-[13.5px] text-ink-600 leading-relaxed whitespace-pre-wrap">{notes.homework}</p>
            </div>
          )}
          {notes?.topics?.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-4">
              {notes.topics.map((t) => (
                <span key={t} className="bg-ink-100 text-ink-600 px-2.5 py-1 rounded-md text-[11px] font-semibold">
                  {t}
                </span>
              ))}
            </div>
          )}
        </section>

        {canReview && (
          <section className="border-t border-line pt-6">
            <h3 className="font-display font-extrabold text-sm tracking-tight mb-3">How was it?</h3>
            <div className="flex gap-1.5 mb-5">
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} type="button" onClick={() => setRating(n)} aria-label={`${n} out of 5`}>
                  <Star
                    size={26}
                    className={cn(
                      "transition-colors",
                      n <= rating ? "fill-amber-400 text-amber-400" : "text-ink-300",
                    )}
                  />
                </button>
              ))}
            </div>
            <div className="space-y-4">
              <Field label="Anything you'd like to say?" hint="Shared with your tutor; may appear on our results page.">
                {(props) => (
                  <Textarea
                    {...props}
                    rows={3}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Finally understood integration by parts…"
                  />
                )}
              </Field>
              <Field label="Any result to celebrate?" hint="Optional — e.g. 'Maths C → A'.">
                {(props) => (
                  <Input {...props} value={outcome} onChange={(e) => setOutcome(e.target.value)} placeholder="Maths C → A" />
                )}
              </Field>
            </div>
          </section>
        )}
      </div>
    </Modal>
  );
}
