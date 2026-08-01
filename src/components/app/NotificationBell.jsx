import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Bell, CalendarDays, MessageSquare, CreditCard, CheckCheck } from "lucide-react";
import { useAppData } from "../../hooks/useAppData";
import { useAuth } from "../../lib/auth";
import { markAllNotificationsRead, markNotificationRead } from "../../lib/api/engagement";
import { relative } from "../../lib/format";
import { cn } from "../../lib/cn";

const ICONS = {
  booking_created: CalendarDays,
  booking_cancelled: CalendarDays,
  message: MessageSquare,
  payment: CreditCard,
  reminder: Bell,
};

export function NotificationBell() {
  const { notifications, unreadNotifications, setNotifications, refreshNotifications } = useAppData();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  // Close on outside click and on Escape.
  useEffect(() => {
    if (!open) return;
    const onClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const markAll = async () => {
    setNotifications((list) => list.map((n) => ({ ...n, read_at: n.read_at || new Date().toISOString() })));
    try {
      await markAllNotificationsRead(user.id);
    } finally {
      refreshNotifications();
    }
  };

  const openOne = async (notification) => {
    if (!notification.read_at) {
      setNotifications((list) =>
        list.map((n) => (n.id === notification.id ? { ...n, read_at: new Date().toISOString() } : n)),
      );
      markNotificationRead(notification.id).catch(() => {});
    }
    setOpen(false);
  };

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((v) => !v)}
        aria-label={`Notifications${unreadNotifications ? `, ${unreadNotifications} unread` : ""}`}
        aria-expanded={open}
        className="relative p-2 rounded-[var(--radius-md)] text-ink-500 hover:text-ink-900 hover:bg-ink-100 transition-colors"
      >
        <Bell size={19} />
        {unreadNotifications > 0 && (
          <span className="absolute top-1 right-1 size-2 rounded-full bg-brand-600 ring-2 ring-surface" />
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 w-[340px] max-w-[calc(100vw-2rem)] bg-surface border border-line rounded-[var(--radius-lg)] shadow-[var(--shadow-lg)] z-50 animate-[scale-in_0.16s_var(--ease-out-quint)] origin-top-right">
          <header className="flex items-center justify-between px-4 py-3 border-b border-line">
            <p className="font-display font-extrabold text-sm tracking-tight">Notifications</p>
            {unreadNotifications > 0 && (
              <button
                onClick={markAll}
                className="inline-flex items-center gap-1.5 text-[12px] font-bold text-brand-600 hover:text-brand-700"
              >
                <CheckCheck size={13} /> Mark all read
              </button>
            )}
          </header>

          <div className="max-h-[380px] overflow-y-auto scroll-thin">
            {notifications.length === 0 ? (
              <p className="text-[13px] text-ink-400 text-center py-10 px-4">
                Nothing yet. Bookings, messages and payment updates will appear here.
              </p>
            ) : (
              notifications.map((n) => {
                const Icon = ICONS[n.kind] || Bell;
                const body = (
                  <div
                    className={cn(
                      "flex gap-3 px-4 py-3 border-b border-line last:border-0 transition-colors hover:bg-ink-50",
                      !n.read_at && "bg-brand-50/50",
                    )}
                  >
                    <span className="size-8 shrink-0 rounded-full bg-brand-50 text-brand-600 grid place-items-center">
                      <Icon size={15} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-bold leading-snug">{n.title}</p>
                      {n.body && <p className="text-[12px] text-ink-500 leading-relaxed mt-0.5">{n.body}</p>}
                      <p className="text-[11px] text-ink-400 mt-1">{relative(n.created_at)}</p>
                    </div>
                    {!n.read_at && <span className="size-2 rounded-full bg-brand-600 shrink-0 mt-1.5" />}
                  </div>
                );

                return n.link ? (
                  <Link key={n.id} to={n.link} onClick={() => openOne(n)} className="block">
                    {body}
                  </Link>
                ) : (
                  <button key={n.id} onClick={() => openOne(n)} className="block w-full text-left">
                    {body}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
