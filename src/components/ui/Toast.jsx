import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";
import { cn } from "../../lib/cn";

const ToastContext = createContext(null);

const ICONS = { success: CheckCircle2, error: AlertCircle, info: Info };
const TONE = {
  success: "border-emerald-200 text-success",
  error: "border-red-200 text-danger",
  info: "border-line text-ink-700",
};

/**
 * App-wide toast notifications. Kept deliberately tiny — one provider, one
 * `toast()` function, auto-dismiss with a manual close.
 */
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const idRef = useRef(0);

  const dismiss = useCallback((id) => {
    setToasts((list) => list.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback(
    (message, { tone = "info", duration = 4500, title } = {}) => {
      const id = ++idRef.current;
      setToasts((list) => [...list, { id, message, tone, title }]);
      if (duration) setTimeout(() => dismiss(id), duration);
      return id;
    },
    [dismiss],
  );

  const value = useMemo(
    () => ({
      toast,
      success: (m, o) => toast(m, { ...o, tone: "success" }),
      error: (m, o) => toast(m, { ...o, tone: "error", duration: 7000 }),
      dismiss,
    }),
    [toast, dismiss],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      {createPortal(
        <div
          className="fixed z-[200] bottom-4 right-4 left-4 sm:left-auto flex flex-col gap-2.5 pointer-events-none"
          aria-live="polite"
        >
          {toasts.map((t) => {
            const Icon = ICONS[t.tone] || Info;
            return (
              <div
                key={t.id}
                className={cn(
                  "pointer-events-auto flex items-start gap-3 bg-surface border rounded-[var(--radius-md)]",
                  "shadow-[var(--shadow-lg)] px-4 py-3 sm:w-[360px] animate-[fade-up_0.28s_var(--ease-out-quint)]",
                  TONE[t.tone],
                )}
              >
                <Icon size={18} className="shrink-0 mt-0.5" aria-hidden />
                <div className="flex-1 min-w-0">
                  {t.title && <p className="text-sm font-bold text-ink-900">{t.title}</p>}
                  <p className="text-[13px] text-ink-600 leading-relaxed break-words">{t.message}</p>
                </div>
                <button
                  onClick={() => dismiss(t.id)}
                  aria-label="Dismiss notification"
                  className="text-ink-400 hover:text-ink-900 shrink-0"
                >
                  <X size={15} />
                </button>
              </div>
            );
          })}
        </div>,
        document.body,
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside <ToastProvider>");
  return ctx;
}
