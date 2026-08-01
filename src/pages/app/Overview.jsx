import { useMemo } from "react";
import { Link } from "react-router-dom";
import {
  CalendarPlus,
  Ticket,
  CheckCircle2,
  Clock,
  Users,
  MessageSquare,
  FolderOpen,
  ArrowRight,
  CalendarDays,
  Wallet,
} from "lucide-react";
import { Button, Card, SkeletonList, EmptyState, Alert } from "../../components/ui";
import { PageHeader, StatTile, SessionCard, NextSessionCard, QuickLink } from "../../components/app/shared";
import { useAsync } from "../../hooks/useAsync";
import { useAuth } from "../../lib/auth";
import { useAppData } from "../../hooks/useAppData";
import { listMyBookings } from "../../lib/api/bookings";
import { money, firstName, duration } from "../../lib/format";
import { usePageMeta } from "../../hooks/usePageMeta";

export default function Overview() {
  usePageMeta({ title: "Dashboard — Elevate", noIndex: true });

  const { profile, isTutor, isOnboarded } = useAuth();
  const { credits, subscription } = useAppData();
  const { data: bookings, loading, error } = useAsync(() => listMyBookings(), []);

  const { next, upcoming, completed, hoursTaught, monthEarnings, todayCount } = useMemo(() => {
    const list = bookings || [];
    const now = Date.now();
    const live = list
      .filter((b) => ["upcoming", "confirmed", "in_progress"].includes(b.status))
      .filter((b) => new Date(b.ends_at || b.starts_at).getTime() > now - 15 * 60_000)
      .sort((a, b) => new Date(a.starts_at) - new Date(b.starts_at));

    const done = list.filter((b) => b.status === "completed");
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const today = new Date().toDateString();

    return {
      next: live[0] || null,
      upcoming: live,
      completed: done,
      hoursTaught: Math.round(done.reduce((sum, b) => sum + (b.duration_minutes || 60), 0) / 60),
      monthEarnings: done
        .filter((b) => new Date(b.starts_at) >= startOfMonth)
        .reduce((sum, b) => sum + (b.price_pence || 0), 0),
      todayCount: live.filter((b) => new Date(b.starts_at).toDateString() === today).length,
    };
  }, [bookings]);

  return (
    <div className="max-w-6xl">
      <PageHeader
        title={`${greetingFor(profile)} 👋`}
        description={
          isTutor
            ? "Your sessions, students and messages at a glance."
            : "Everything you've got booked, and everything you need to get more out of it."
        }
        actions={
          isTutor ? (
            <Button to="/app/availability" variant="outline">
              <Clock size={16} /> Edit availability
            </Button>
          ) : (
            <Button to="/app/book">
              <CalendarPlus size={16} /> Book a session
            </Button>
          )
        }
      />

      {!isOnboarded && !isTutor && (
        <Alert tone="info" title="Finish setting up your profile" className="mb-6">
          Two more questions and your tutor will know exactly what to prepare.{" "}
          <Link to="/app/onboarding" className="font-bold underline">
            Complete it now
          </Link>
        </Alert>
      )}

      {error && (
        <Alert tone="error" className="mb-6">
          {error}
        </Alert>
      )}

      {next && (
        <div className="mb-6">
          <NextSessionCard booking={next} isTutor={isTutor} />
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {isTutor ? (
          <>
            <StatTile icon={CalendarDays} label="Sessions today" value={todayCount} />
            <StatTile icon={Clock} label="Upcoming sessions" value={upcoming.length} tone="neutral" />
            <StatTile icon={CheckCircle2} label="Hours taught" value={hoursTaught} tone="success" />
            <StatTile
              icon={Wallet}
              label="Earned this month"
              value={money(monthEarnings)}
              sub="From completed sessions"
              tone="warning"
            />
          </>
        ) : (
          <>
            <StatTile
              icon={Ticket}
              label="Lesson credits"
              value={credits}
              sub={subscription?.plan?.name ? `${subscription.plan.name} plan` : "No active plan"}
              tone={credits > 0 ? "brand" : "warning"}
            />
            <StatTile icon={CalendarDays} label="Upcoming sessions" value={upcoming.length} tone="neutral" />
            <StatTile icon={CheckCircle2} label="Sessions completed" value={completed.length} tone="success" />
            <StatTile icon={Clock} label="Hours learned" value={duration(hoursTaught * 60)} tone="neutral" />
          </>
        )}
      </div>

      {!isTutor && credits === 0 && (
        <Card className="mb-8 flex flex-col sm:flex-row sm:items-center gap-4 bg-brand-50/70 border-brand-100">
          <Ticket size={22} className="text-brand-600 shrink-0" />
          <div className="flex-1">
            <p className="font-bold text-[14px] mb-0.5">You're out of lesson credits</p>
            <p className="text-[13px] text-ink-600 leading-relaxed">
              Pick a monthly plan or buy a single lesson, and you'll be able to book straight away.
            </p>
          </div>
          <Button to="/app/billing" className="shrink-0">
            See plans <ArrowRight size={15} />
          </Button>
        </Card>
      )}

      <div className="grid lg:grid-cols-[1.6fr_1fr] gap-6">
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg font-extrabold tracking-tight">
              {isTutor ? "Your schedule" : "Upcoming sessions"}
            </h2>
            <Link to="/app/sessions" className="text-[13px] font-bold text-brand-600 hover:text-brand-700">
              View all
            </Link>
          </div>

          {loading ? (
            <SkeletonList rows={2} />
          ) : upcoming.length === 0 ? (
            <EmptyState
              icon={CalendarDays}
              title={isTutor ? "Nothing booked yet" : "No sessions booked"}
              description={
                isTutor
                  ? "Sessions students book with you will appear here. Make sure your availability is up to date so they can find a slot."
                  : "Book your first session and it'll show up here with a Join button when it's time."
              }
              action={
                isTutor ? (
                  <Button to="/app/availability" variant="soft">
                    Set your availability
                  </Button>
                ) : (
                  <Button to="/app/book" variant="soft">
                    Book a session
                  </Button>
                )
              }
            />
          ) : (
            <div className="flex flex-col gap-3">
              {upcoming.slice(0, 4).map((b) => (
                <SessionCard key={b.id} booking={b} isTutor={isTutor} />
              ))}
            </div>
          )}
        </section>

        <aside className="space-y-3">
          <h2 className="font-display text-lg font-extrabold tracking-tight mb-4">Quick actions</h2>
          {isTutor ? (
            <>
              <QuickLink to="/app/students" icon={Users} title="My students" description="Who you're teaching" />
              <QuickLink to="/app/messages" icon={MessageSquare} title="Messages" description="Reply to your students" />
              <QuickLink to="/app/availability" icon={Clock} title="Availability" description="Hours and time off" />
              <QuickLink to="/app/resources" icon={FolderOpen} title="Resources" description="Share worksheets" />
            </>
          ) : (
            <>
              <QuickLink to="/app/book" icon={CalendarPlus} title="Book a session" description="Pick a tutor and time" />
              <QuickLink to="/app/messages" icon={MessageSquare} title="Message your tutor" description="Ask a question" />
              <QuickLink to="/app/resources" icon={FolderOpen} title="Resources" description="Worksheets and notes" />
              <QuickLink to="/app/billing" icon={Ticket} title="Billing & credits" description="Plans and receipts" />
            </>
          )}
        </aside>
      </div>
    </div>
  );
}

function greetingFor(profile) {
  const name = firstName(profile?.full_name);
  const hour = new Date().getHours();
  const part = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  return name ? `${part}, ${name}` : part;
}
