import { Link } from "react-router-dom";
import { cn } from "../../lib/cn";

/**
 * The Elevate mark: three ascending bars under a chevron — "rising up".
 * `light` flips the wordmark for dark backgrounds.
 */
export function LogoMark({ size = 32, className }) {
  return (
    <svg
      height={size}
      width={size}
      viewBox="0 0 60 60"
      fill="none"
      className={cn("shrink-0", className)}
      aria-hidden
    >
      <rect x="0" y="40" width="13" height="20" rx="4" fill="var(--color-brand-300)" />
      <rect x="18" y="26" width="13" height="34" rx="4" fill="var(--color-brand-500)" />
      <rect x="36" y="8" width="13" height="52" rx="4" fill="var(--color-brand-600)" />
      <path
        d="M3 18 L24.5 0 L46 18"
        fill="none"
        stroke="var(--color-brand-600)"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Logo({ size = 30, light = false, to = "/", className, showWordmark = true }) {
  const inner = (
    <>
      <LogoMark size={size} />
      {showWordmark && (
        <span
          className={cn("font-display font-extrabold tracking-[-0.045em] leading-none", light ? "text-white" : "text-ink-900")}
          style={{ fontSize: size * 0.68 }}
        >
          Elevate<span className="text-brand-600">.</span>
        </span>
      )}
    </>
  );

  const classes = cn("inline-flex items-center gap-2.5 select-none", className);

  if (!to) return <span className={classes}>{inner}</span>;
  return (
    <Link to={to} className={classes} aria-label="Elevate home">
      {inner}
    </Link>
  );
}
