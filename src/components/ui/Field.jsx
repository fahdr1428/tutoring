import { forwardRef, useId } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "../../lib/cn";

const base =
  "w-full bg-white border border-line rounded-[var(--radius-md)] px-3.5 text-sm text-ink-900 " +
  "placeholder:text-ink-400 transition-colors duration-150 " +
  "focus:outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/12 " +
  "disabled:bg-ink-50 disabled:text-ink-400 disabled:cursor-not-allowed";

/**
 * Label + control + hint/error wrapper. Wires htmlFor/id and aria-describedby
 * automatically so every form in the app is accessible without extra thought.
 */
export function Field({ label, hint, error, required, children, className, htmlFor }) {
  const generated = useId();
  const id = htmlFor || generated;
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      {label && (
        <label htmlFor={id} className="text-[13px] font-bold text-ink-900">
          {label}
          {required && <span className="text-brand-600"> *</span>}
        </label>
      )}
      {typeof children === "function"
        ? children({ id, "aria-describedby": describedBy, "aria-invalid": !!error })
        : children}
      {hint && !error && (
        <p id={`${id}-hint`} className="text-xs text-ink-500">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="text-xs font-semibold text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

export const Input = forwardRef(function Input({ className, invalid, ...props }, ref) {
  return (
    <input
      ref={ref}
      className={cn(base, "h-11", invalid && "border-danger focus:border-danger focus:ring-danger/12", className)}
      {...props}
    />
  );
});

export const Textarea = forwardRef(function Textarea({ className, rows = 4, ...props }, ref) {
  return <textarea ref={ref} rows={rows} className={cn(base, "py-3 resize-y leading-relaxed", className)} {...props} />;
});

export const Select = forwardRef(function Select({ className, children, ...props }, ref) {
  return (
    <div className="relative">
      <select ref={ref} className={cn(base, "h-11 appearance-none pr-10 cursor-pointer", className)} {...props}>
        {children}
      </select>
      <ChevronDown
        size={16}
        className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-400"
        aria-hidden
      />
    </div>
  );
});

/** Checkbox with its label as one clickable target. */
export function Checkbox({ label, description, className, ...props }) {
  const id = useId();
  return (
    <label
      htmlFor={id}
      className={cn(
        "flex gap-3 items-start cursor-pointer rounded-[var(--radius-md)] p-3 -m-3",
        "hover:bg-ink-50 transition-colors",
        className,
      )}
    >
      <input
        id={id}
        type="checkbox"
        className="mt-0.5 size-[18px] shrink-0 accent-[var(--color-brand-600)] cursor-pointer"
        {...props}
      />
      <span>
        <span className="block text-sm font-semibold text-ink-900">{label}</span>
        {description && <span className="block text-xs text-ink-500 mt-0.5">{description}</span>}
      </span>
    </label>
  );
}
