import { cn } from "../../lib/cn";

/**
 * Underlined tab bar. Controlled: pass `value`, `onChange` and an array of
 * { id, label, icon?, count? }.
 */
export function Tabs({ tabs, value, onChange, className, dark }) {
  return (
    <div
      role="tablist"
      className={cn("flex gap-1 overflow-x-auto scroll-thin border-b", dark ? "border-ink-800" : "border-line", className)}
    >
      {tabs.map((tab) => {
        const active = tab.id === value;
        const Icon = tab.icon;
        return (
          <button
            key={tab.id}
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.id)}
            className={cn(
              "relative flex items-center gap-2 px-4 py-2.5 text-[13px] font-bold whitespace-nowrap",
              "border-b-2 -mb-px transition-colors duration-150",
              active
                ? "border-brand-600 text-brand-600"
                : cn("border-transparent", dark ? "text-ink-400 hover:text-white" : "text-ink-500 hover:text-ink-900"),
            )}
          >
            {Icon && <Icon size={15} />}
            {tab.label}
            {tab.count > 0 && (
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.5 text-[10px] font-extrabold",
                  active ? "bg-brand-600 text-white" : "bg-ink-200 text-ink-600",
                )}
              >
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/** Pill-style segmented control for tighter spaces (e.g. filters). */
export function SegmentedControl({ options, value, onChange, className }) {
  return (
    <div className={cn("inline-flex gap-1 p-1 bg-ink-100 rounded-[var(--radius-md)]", className)}>
      {options.map((opt) => {
        const active = opt.id === value;
        return (
          <button
            key={opt.id}
            onClick={() => onChange(opt.id)}
            aria-pressed={active}
            className={cn(
              "px-3.5 py-1.5 rounded-[var(--radius-sm)] text-xs font-bold transition-all duration-200",
              active ? "bg-surface text-ink-900 shadow-[var(--shadow-xs)]" : "text-ink-500 hover:text-ink-900",
            )}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
