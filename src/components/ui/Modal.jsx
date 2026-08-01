import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "../../lib/cn";
import { IconButton } from "./Button";

const WIDTHS = {
  sm: "max-w-sm",
  md: "max-w-md",
  lg: "max-w-lg",
  xl: "max-w-2xl",
  "2xl": "max-w-4xl",
};

/**
 * Accessible dialog: closes on Escape and backdrop click, locks body scroll,
 * traps focus inside, and returns focus to the trigger on close.
 */
export function Modal({ open, onClose, title, description, size = "md", footer, children, className }) {
  const panelRef = useRef(null);
  const restoreRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    restoreRef.current = document.activeElement;

    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        onClose?.();
        return;
      }
      if (e.key !== "Tab") return;
      // Focus trap: cycle within the panel.
      const focusables = panelRef.current?.querySelectorAll(
        'a[href],button:not([disabled]),textarea,input,select,[tabindex]:not([tabindex="-1"])',
      );
      if (!focusables?.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    // Move focus into the dialog on the next frame (after mount paints).
    const raf = requestAnimationFrame(() => {
      const target = panelRef.current?.querySelector("[data-autofocus]") || panelRef.current;
      target?.focus?.();
    });

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = overflow;
      cancelAnimationFrame(raf);
      restoreRef.current?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="absolute inset-0 bg-ink-900/55 backdrop-blur-[3px] animate-[fade-in_0.2s_ease]" onClick={onClose} />
      <div
        ref={panelRef}
        tabIndex={-1}
        className={cn(
          "relative w-full bg-surface shadow-[var(--shadow-lg)] outline-none",
          "rounded-t-[var(--radius-2xl)] sm:rounded-[var(--radius-xl)]",
          "max-h-[92vh] flex flex-col animate-[scale-in_0.24s_var(--ease-out-quint)]",
          WIDTHS[size],
          className,
        )}
      >
        {(title || onClose) && (
          <header className="flex items-start gap-4 p-5 sm:p-6 pb-4 border-b border-line">
            <div className="flex-1 min-w-0">
              {title && <h2 className="font-display text-xl font-extrabold tracking-tight">{title}</h2>}
              {description && <p className="text-sm text-ink-500 mt-1 leading-relaxed">{description}</p>}
            </div>
            {onClose && (
              <IconButton label="Close" onClick={onClose} className="-mt-1 -mr-1">
                <X size={18} />
              </IconButton>
            )}
          </header>
        )}
        <div className="flex-1 overflow-y-auto scroll-thin p-5 sm:p-6">{children}</div>
        {footer && (
          <footer className="flex items-center justify-end gap-2.5 p-5 sm:p-6 pt-4 border-t border-line bg-ink-50/60 rounded-b-[var(--radius-xl)]">
            {footer}
          </footer>
        )}
      </div>
    </div>,
    document.body,
  );
}

/** Confirmation prompt for destructive actions (cancel session, sign out). */
export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title = "Are you sure?",
  description,
  confirmLabel = "Confirm",
  tone = "danger",
  loading,
}) {
  return (
    <Modal open={open} onClose={onClose} title={title} description={description} size="sm">
      <div className="flex gap-2.5 justify-end">
        <button
          onClick={onClose}
          className="h-11 px-5 rounded-[var(--radius-md)] border border-line text-sm font-semibold text-ink-600 hover:bg-ink-50"
        >
          Never mind
        </button>
        <button
          data-autofocus
          onClick={onConfirm}
          disabled={loading}
          className={cn(
            "h-11 px-5 rounded-[var(--radius-md)] text-sm font-semibold text-white disabled:opacity-50",
            tone === "danger" ? "bg-danger hover:brightness-110" : "bg-brand-600 hover:bg-brand-700",
          )}
        >
          {loading ? "Working…" : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
