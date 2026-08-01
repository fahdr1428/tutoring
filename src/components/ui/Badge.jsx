import { cn } from "../../lib/cn";

const TONES = {
  neutral: "bg-ink-100 text-ink-600 border-ink-200",
  brand: "bg-brand-50 text-brand-700 border-brand-100",
  success: "bg-success-soft text-success border-emerald-200",
  warning: "bg-warning-soft text-warning border-amber-200",
  danger: "bg-danger-soft text-danger border-red-200",
  info: "bg-info-soft text-info border-blue-200",
  dark: "bg-ink-900 text-white border-ink-900",
};

export function Badge({ tone = "neutral", size = "md", className, children, dot }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border font-bold whitespace-nowrap",
        size === "sm" ? "px-2 py-0.5 text-[10px]" : "px-2.5 py-1 text-[11px]",
        TONES[tone],
        className,
      )}
    >
      {dot && <span className="size-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}

/** Maps a booking status straight to a coloured pill. */
const STATUS_TONES = {
  upcoming: "brand",
  confirmed: "brand",
  in_progress: "success",
  completed: "success",
  cancelled: "neutral",
  no_show: "danger",
  pending_payment: "warning",
};

const STATUS_LABELS = {
  upcoming: "Upcoming",
  confirmed: "Confirmed",
  in_progress: "Live now",
  completed: "Completed",
  cancelled: "Cancelled",
  no_show: "No show",
  pending_payment: "Awaiting payment",
};

export function StatusBadge({ status, size }) {
  return (
    <Badge tone={STATUS_TONES[status] || "neutral"} size={size} dot={status === "in_progress"}>
      {STATUS_LABELS[status] || status}
    </Badge>
  );
}
