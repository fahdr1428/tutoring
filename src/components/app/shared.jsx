import { Link } from "react-router-dom";
import { Video, Clock, MessageSquare, MoreHorizontal, MapPin } from "lucide-react";
import { Avatar, Badge, Button, Card, StatusBadge } from "../ui";
import { cn } from "../../lib/cn";
import { sessionWhen, duration, joinWindow, relative } from "../../lib/format";

/** Page title block used at the top of every dashboard route. */
export function PageHeader({ title, description, actions, className }) {
  return (
    <div className={cn("flex flex-wrap items-start justify-between gap-4 mb-6", className)}>
      <div>
        <h1 className="text-[clamp(1.5rem,3vw,2rem)]">{title}</h1>
        {description && <p className="text-[14px] text-ink-500 mt-1.5 max-w-2xl leading-relaxed">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2.5">{actions}</div>}
    </div>
  );
}

/** Small metric tile for the overview and earnings pages. */
export function StatTile({ icon: Icon, label, value, sub, tone = "brand" }) {
  const tones = {
    brand: "bg-brand-50 text-brand-600",
    success: "bg-success-soft text-success",
    warning: "bg-warning-soft text-warning",
    neutral: "bg-ink-100 text-ink-600",
  };
  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <span className={cn("size-9 rounded-[var(--radius-md)] grid place-items-center", tones[tone])}>
          {Icon && <Icon size={17} />}
        </span>
      </div>
      <div>
        <p className="font-display text-[1.9rem] font-extrabold tracking-[-0.045em] leading-none">{value}</p>
        <p className="text-[12px] text-ink-500 mt-1.5 font-semibold">{label}</p>
        {sub && <p className="text-[11px] text-ink-400 mt-1">{sub}</p>}
      </div>
    </Card>
  );
}

/**
 * A booking row. Shows the other participant, when it is, and the right action
 * for the moment — Join goes live ten minutes before the start.
 */
export function SessionCard({ booking, isTutor, onCancel, onMessage, onNotes, compact }) {
  const other = isTutor ? booking.student : booking.tutor;
  const { canJoin, isLive, minutesUntil } = joinWindow(booking);
  const isPast = ["completed", "cancelled", "no_show"].includes(booking.status);

  return (
    <Card
      className={cn(
        "flex flex-col sm:flex-row sm:items-center gap-4",
        isPast && "opacity-70",
        isLive && "border-success ring-1 ring-success/20",
      )}
      padded={false}
    >
      <div className="flex items-center gap-4 flex-1 min-w-0 p-4 sm:p-5 sm:pr-0">
        <Avatar name={other?.full_name} src={other?.avatar_url} size="md" />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="font-bold text-[14px] truncate">{booking.subject}</p>
            <StatusBadge status={booking.status} size="sm" />
            {booking.level && (
              <Badge tone="neutral" size="sm">
                {booking.level}
              </Badge>
            )}
          </div>
          <p className="text-[12.5px] text-ink-500 mt-0.5 truncate">
            with {other?.full_name || other?.email || "your tutor"}
          </p>
          <p className="text-[12.5px] text-ink-600 font-semibold mt-1 flex items-center gap-1.5 flex-wrap">
            <Clock size={12} className="text-ink-400" />
            {sessionWhen(booking.starts_at)}
            <span className="text-ink-400 font-normal">· {duration(booking.duration_minutes)}</span>
            {!isPast && minutesUntil > 10 && minutesUntil < 60 * 48 && (
              <span className="text-brand-600 font-bold">· starts {relative(booking.starts_at)}</span>
            )}
          </p>
        </div>
      </div>

      {!compact && (
        <div className="flex items-center gap-2 p-4 sm:p-5 sm:pl-0 border-t sm:border-t-0 border-line">
          {onMessage && (
            <Button variant="ghost" size="sm" onClick={() => onMessage(booking)} aria-label="Message">
              <MessageSquare size={15} />
              <span className="sm:hidden">Message</span>
            </Button>
          )}
          {isPast && onNotes && (
            <Button variant="outline" size="sm" onClick={() => onNotes(booking)}>
              {isTutor ? "Write notes" : "Session notes"}
            </Button>
          )}
          {!isPast && onCancel && (
            <Button variant="ghost" size="sm" onClick={() => onCancel(booking)}>
              Cancel
            </Button>
          )}
          {!isPast && (
            <Button
              to={canJoin ? `/app/classroom/${booking.id}` : undefined}
              disabled={!canJoin}
              size="sm"
              variant={isLive ? "success" : "primary"}
              title={canJoin ? "Open the classroom" : "You can join from 10 minutes before the start"}
            >
              <Video size={15} />
              {isLive ? "Join now" : canJoin ? "Join" : "Join"}
            </Button>
          )}
        </div>
      )}
    </Card>
  );
}

/** Highlighted "your next session" panel on the overview page. */
export function NextSessionCard({ booking, isTutor }) {
  if (!booking) return null;
  const other = isTutor ? booking.student : booking.tutor;
  const { canJoin, isLive, minutesUntil } = joinWindow(booking);

  return (
    <Card className="bg-ink-900 text-white border-ink-900 relative overflow-hidden">
      <div className="absolute -top-20 -right-16 size-64 rounded-full bg-brand-600/30 blur-[70px]" />
      <div className="relative flex flex-col lg:flex-row lg:items-center gap-6">
        <div className="flex-1 min-w-0">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.1em] text-brand-400 mb-3">
            {isLive ? "Happening now" : "Your next session"}
          </p>
          <h2 className="text-white text-2xl mb-2">{booking.subject}</h2>
          <div className="flex items-center gap-3 text-[13.5px] text-ink-300">
            <Avatar name={other?.full_name} src={other?.avatar_url} size="sm" ring />
            <span>with {other?.full_name}</span>
          </div>
          <p className="text-[13.5px] text-ink-400 mt-3 flex items-center gap-2">
            <Clock size={14} />
            {sessionWhen(booking.starts_at)} · {duration(booking.duration_minutes)}
          </p>
          {booking.goals && (
            <p className="text-[13px] text-ink-400 mt-3 flex items-start gap-2 max-w-lg">
              <MapPin size={14} className="shrink-0 mt-0.5" />
              <span className="leading-relaxed">{booking.goals}</span>
            </p>
          )}
        </div>

        <div className="shrink-0 flex flex-col gap-2.5 lg:w-52">
          <Button
            to={canJoin ? `/app/classroom/${booking.id}` : undefined}
            disabled={!canJoin}
            size="lg"
            variant={isLive ? "success" : "primary"}
            fullWidth
          >
            <Video size={17} /> {isLive ? "Join now" : "Join classroom"}
          </Button>
          {!canJoin && (
            <p className="text-[11.5px] text-ink-500 text-center leading-relaxed">
              {minutesUntil > 0
                ? `Opens 10 minutes before the start (${relative(booking.starts_at)})`
                : "This session has finished."}
            </p>
          )}
          <Button
            to="/app/messages"
            size="sm"
            variant="outline"
            fullWidth
            className="border-ink-700 text-white hover:bg-white/10"
          >
            <MessageSquare size={15} /> Message {isTutor ? "student" : "tutor"}
          </Button>
        </div>
      </div>
    </Card>
  );
}

/** Compact link row used in overview lists. */
export function QuickLink({ to, icon: Icon, title, description }) {
  return (
    <Card as={Link} to={to} interactive className="flex items-center gap-4">
      <span className="size-10 shrink-0 rounded-[var(--radius-md)] bg-brand-50 text-brand-600 grid place-items-center">
        <Icon size={18} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[14px] font-bold">{title}</p>
        <p className="text-[12.5px] text-ink-500 truncate">{description}</p>
      </div>
      <MoreHorizontal size={16} className="text-ink-300 shrink-0" />
    </Card>
  );
}
