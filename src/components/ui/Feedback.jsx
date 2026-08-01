import { Loader2, AlertCircle, CheckCircle2, Info, TriangleAlert } from "lucide-react";
import { cn } from "../../lib/cn";

export function Spinner({ size = 20, className }) {
  return <Loader2 size={size} className={cn("animate-spin text-brand-600", className)} aria-hidden />;
}

/** Full-pane loading state, used while a route's data resolves. */
export function LoadingPane({ label = "Loading…", className }) {
  return (
    <div className={cn("flex flex-col items-center justify-center gap-3 py-20 text-ink-500", className)} role="status">
      <Spinner size={26} />
      <span className="text-sm">{label}</span>
    </div>
  );
}

export function Skeleton({ className }) {
  return <div className={cn("skeleton", className)} aria-hidden />;
}

/** Placeholder for a list that hasn't loaded yet — keeps layout from jumping. */
export function SkeletonList({ rows = 3, className }) {
  return (
    <div className={cn("flex flex-col gap-3", className)} aria-hidden>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="bg-surface border border-line rounded-[var(--radius-lg)] p-5 flex gap-4 items-center">
          <Skeleton className="size-11 rounded-full" />
          <div className="flex-1 flex flex-col gap-2">
            <Skeleton className="h-3.5 w-1/3" />
            <Skeleton className="h-3 w-1/2" />
          </div>
          <Skeleton className="h-9 w-28 rounded-[var(--radius-md)]" />
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action, className }) {
  return (
    <div
      className={cn(
        "flex flex-col items-center text-center gap-3 py-14 px-6",
        "bg-surface border border-dashed border-line rounded-[var(--radius-lg)]",
        className,
      )}
    >
      {Icon && (
        <span className="size-12 rounded-[var(--radius-md)] bg-brand-50 text-brand-600 grid place-items-center">
          <Icon size={22} />
        </span>
      )}
      <div>
        <p className="font-display text-lg font-extrabold tracking-tight">{title}</p>
        {description && <p className="text-sm text-ink-500 mt-1.5 max-w-sm leading-relaxed">{description}</p>}
      </div>
      {action}
    </div>
  );
}

const ALERT_STYLES = {
  info: { cls: "bg-info-soft text-info border-blue-200", Icon: Info },
  success: { cls: "bg-success-soft text-success border-emerald-200", Icon: CheckCircle2 },
  warning: { cls: "bg-warning-soft text-warning border-amber-200", Icon: TriangleAlert },
  error: { cls: "bg-danger-soft text-danger border-red-200", Icon: AlertCircle },
};

export function Alert({ tone = "info", title, children, className, action }) {
  const { cls, Icon } = ALERT_STYLES[tone] || ALERT_STYLES.info;
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn("flex gap-3 items-start border rounded-[var(--radius-md)] p-3.5 text-[13px]", cls, className)}
    >
      <Icon size={17} className="shrink-0 mt-px" aria-hidden />
      <div className="flex-1 min-w-0 leading-relaxed">
        {title && <p className="font-bold mb-0.5">{title}</p>}
        {children}
      </div>
      {action}
    </div>
  );
}
