import { cn } from "../../lib/cn";

/**
 * Surface container. `interactive` adds the lift-on-hover treatment used by
 * anything clickable (tutor cards, plan cards, session rows).
 */
export function Card({ as: Tag = "div", className, interactive, padded = true, children, ...props }) {
  return (
    <Tag
      className={cn(
        "bg-surface border border-line rounded-[var(--radius-lg)]",
        padded && "p-5 sm:p-6",
        interactive &&
          "cursor-pointer transition-all duration-300 [transition-timing-function:var(--ease-out-quint)] " +
            "hover:-translate-y-1 hover:shadow-[var(--shadow-lg)] hover:border-brand-200",
        className,
      )}
      {...props}
    >
      {children}
    </Tag>
  );
}

export function CardTitle({ children, className, ...props }) {
  return (
    <h3 className={cn("font-display text-lg font-extrabold tracking-tight", className)} {...props}>
      {children}
    </h3>
  );
}

export function CardDescription({ children, className }) {
  return <p className={cn("text-sm text-ink-500 leading-relaxed", className)}>{children}</p>;
}

/** Section heading used across marketing and dashboard pages. */
export function SectionHeading({ eyebrow, title, description, align = "left", dark, className }) {
  return (
    <div
      className={cn(
        "flex flex-col gap-3",
        align === "center" && "items-center text-center mx-auto max-w-2xl",
        className,
      )}
    >
      {eyebrow && <span className={cn("eyebrow w-fit", dark && "eyebrow-dark")}>{eyebrow}</span>}
      {title && (
        <h2
          className={cn(
            "text-[clamp(1.75rem,4vw,2.75rem)]",
            dark ? "text-white" : "text-ink-900",
          )}
        >
          {title}
        </h2>
      )}
      {description && (
        <p className={cn("text-[15px] leading-relaxed max-w-xl", dark ? "text-ink-400" : "text-ink-500")}>
          {description}
        </p>
      )}
    </div>
  );
}
