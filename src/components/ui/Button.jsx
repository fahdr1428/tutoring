import { forwardRef } from "react";
import { Link } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { cn } from "../../lib/cn";

const VARIANTS = {
  primary:
    "bg-brand-600 text-white shadow-[var(--shadow-brand)] hover:bg-brand-700 hover:-translate-y-0.5 active:translate-y-0",
  dark: "bg-ink-900 text-white hover:bg-ink-800 hover:-translate-y-0.5 active:translate-y-0",
  white: "bg-white text-ink-900 shadow-[var(--shadow-sm)] hover:shadow-[var(--shadow-md)] hover:-translate-y-0.5",
  outline: "bg-transparent text-ink-900 border border-line hover:border-ink-900 hover:bg-white",
  ghost: "bg-transparent text-ink-500 hover:bg-ink-100 hover:text-ink-900",
  soft: "bg-brand-50 text-brand-700 border border-brand-100 hover:bg-brand-100",
  danger: "bg-danger text-white hover:brightness-110",
  dangerSoft: "bg-danger-soft text-danger border border-red-200 hover:bg-red-100",
  success: "bg-success text-white hover:brightness-110",
};

const SIZES = {
  xs: "h-8 px-3 text-xs gap-1.5 rounded-[var(--radius-xs)]",
  sm: "h-9 px-4 text-[13px] gap-2 rounded-[var(--radius-sm)]",
  md: "h-11 px-5 text-sm gap-2 rounded-[var(--radius-md)]",
  lg: "h-[52px] px-7 text-[15px] gap-2.5 rounded-[var(--radius-md)]",
  icon: "h-10 w-10 rounded-[var(--radius-md)]",
};

/**
 * The one button in the app. Renders as <button>, <Link> (`to`) or <a> (`href`)
 * depending on which prop you pass, so styling never diverges between them.
 */
export const Button = forwardRef(function Button(
  {
    variant = "primary",
    size = "md",
    className,
    loading = false,
    disabled,
    fullWidth,
    to,
    href,
    children,
    ...props
  },
  ref,
) {
  const classes = cn(
    "inline-flex items-center justify-center font-semibold whitespace-nowrap",
    "transition-all duration-200 [transition-timing-function:var(--ease-out-quint)]",
    "disabled:opacity-50 disabled:pointer-events-none select-none cursor-pointer",
    VARIANTS[variant],
    SIZES[size],
    fullWidth && "w-full",
    className,
  );

  const content = (
    <>
      {loading && <Loader2 size={16} className="animate-spin" aria-hidden />}
      {children}
    </>
  );

  if (to) {
    return (
      <Link ref={ref} to={to} className={classes} {...props}>
        {content}
      </Link>
    );
  }
  if (href) {
    return (
      <a ref={ref} href={href} className={classes} {...props}>
        {content}
      </a>
    );
  }
  return (
    <button ref={ref} className={classes} disabled={disabled || loading} {...props}>
      {content}
    </button>
  );
});

/** Icon-only button. Always pass `label` — it becomes the accessible name. */
export function IconButton({ label, className, variant = "ghost", ...props }) {
  return (
    <Button
      size="icon"
      variant={variant}
      aria-label={label}
      title={label}
      className={cn("shrink-0", className)}
      {...props}
    />
  );
}
