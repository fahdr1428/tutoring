import { useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  CalendarDays,
  CalendarPlus,
  MessageSquare,
  CreditCard,
  FolderOpen,
  Settings,
  Users,
  Clock,
  Wallet,
  Menu,
  X,
  LogOut,
  Ticket,
} from "lucide-react";
import { Logo } from "../brand/Logo";
import { Avatar, Badge, Button, Alert } from "../ui";
import { NotificationBell } from "./NotificationBell";
import { useAuth } from "../../lib/auth";
import { useAppData } from "../../hooks/useAppData";
import { isSupabaseConfigured } from "../../lib/supabase";
import { cn } from "../../lib/cn";
import { firstName } from "../../lib/format";

const STUDENT_NAV = [
  { to: "/app", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/app/sessions", label: "My sessions", icon: CalendarDays },
  { to: "/app/book", label: "Book a session", icon: CalendarPlus },
  { to: "/app/messages", label: "Messages", icon: MessageSquare, badge: "unread" },
  { to: "/app/resources", label: "Resources", icon: FolderOpen },
  { to: "/app/billing", label: "Billing & credits", icon: CreditCard },
];

const TUTOR_NAV = [
  { to: "/app", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/app/sessions", label: "Schedule", icon: CalendarDays },
  { to: "/app/students", label: "My students", icon: Users },
  { to: "/app/messages", label: "Messages", icon: MessageSquare, badge: "unread" },
  { to: "/app/availability", label: "Availability", icon: Clock },
  { to: "/app/resources", label: "Resources", icon: FolderOpen },
  { to: "/app/earnings", label: "Earnings", icon: Wallet },
];

export default function AppLayout() {
  const { profile, isTutor, signOut } = useAuth();
  const { totalUnread, credits } = useAppData();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  const nav = isTutor ? TUTOR_NAV : STUDENT_NAV;

  const sidebar = (
    <div className="flex flex-col h-full">
      <div className="px-5 h-16 flex items-center border-b border-line shrink-0">
        <Logo size={26} to="/app" />
      </div>

      <nav className="flex-1 overflow-y-auto scroll-thin p-3 space-y-0.5" aria-label="Dashboard">
        {nav.map((item) => (
          <NavItem key={item.to} item={item} unread={totalUnread} onNavigate={() => setMobileOpen(false)} />
        ))}

        <div className="pt-4 mt-4 border-t border-line space-y-0.5">
          <NavItem
            item={{ to: "/app/settings", label: "Settings", icon: Settings }}
            onNavigate={() => setMobileOpen(false)}
          />
        </div>
      </nav>

      {!isTutor && (
        <div className="p-3 shrink-0">
          <div className="rounded-[var(--radius-md)] bg-brand-600 text-white p-4">
            <div className="flex items-center gap-2 mb-1.5">
              <Ticket size={15} />
              <span className="text-[11px] font-extrabold uppercase tracking-wide opacity-80">Lesson credits</span>
            </div>
            <p className="font-display text-3xl font-extrabold tracking-[-0.04em] leading-none mb-3">{credits}</p>
            <Button
              to="/app/billing"
              size="xs"
              variant="white"
              fullWidth
              onClick={() => setMobileOpen(false)}
              className="shadow-none"
            >
              {credits > 0 ? "Manage plan" : "Get credits"}
            </Button>
          </div>
        </div>
      )}

      <div className="p-3 border-t border-line shrink-0">
        <div className="flex items-center gap-2.5 px-2 py-2">
          <Avatar name={profile?.full_name} src={profile?.avatar_url} size="sm" />
          <div className="flex-1 min-w-0">
            <p className="text-[13px] font-bold truncate">{profile?.full_name || "Your account"}</p>
            <p className="text-[11px] text-ink-400 truncate">{profile?.email}</p>
          </div>
          <button
            onClick={signOut}
            aria-label="Sign out"
            title="Sign out"
            className="p-1.5 text-ink-400 hover:text-danger rounded-md hover:bg-ink-100"
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-paper lg:grid lg:grid-cols-[260px_1fr]">
      {/* Desktop sidebar */}
      <aside className="hidden lg:block border-r border-line bg-surface sticky top-0 h-screen">{sidebar}</aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <>
          <div className="lg:hidden fixed inset-0 z-40 bg-ink-900/50" onClick={() => setMobileOpen(false)} />
          <aside className="lg:hidden fixed inset-y-0 left-0 z-50 w-[270px] bg-surface border-r border-line animate-[fade-in_0.2s_ease]">
            {sidebar}
          </aside>
        </>
      )}

      <div className="flex flex-col min-w-0">
        <header className="h-16 bg-surface/80 backdrop-blur border-b border-line sticky top-0 z-30 flex items-center gap-3 px-4 sm:px-6">
          <button
            className="lg:hidden p-2 -ml-2 text-ink-700"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Open menu"
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>

          <div className="lg:hidden">
            <Logo size={24} to="/app" showWordmark={false} />
          </div>

          <div className="hidden sm:block">
            <p className="text-[13px] text-ink-500">
              {greeting()}, <strong className="text-ink-900">{firstName(profile?.full_name) || "there"}</strong>
            </p>
          </div>

          <div className="ml-auto flex items-center gap-2">
            {isTutor && (
              <Badge tone="brand" className="hidden sm:inline-flex">
                Tutor
              </Badge>
            )}
            {!isTutor && (
              <Badge tone={credits > 0 ? "success" : "warning"} className="hidden sm:inline-flex">
                {credits} {credits === 1 ? "credit" : "credits"}
              </Badge>
            )}
            <NotificationBell />
            <Avatar name={profile?.full_name} src={profile?.avatar_url} size="sm" className="hidden sm:block" />
          </div>
        </header>

        <main className="flex-1 min-w-0">
          {!isSupabaseConfigured && (
            <div className="p-4 sm:p-6 pb-0">
              <Alert tone="error" title="Backend not connected">
                This deployment is missing its Supabase environment variables, so nothing here can load. See
                DEPLOYMENT.md, step 3.
              </Alert>
            </div>
          )}
          {/* Messages manages its own full-height layout; other pages get padding. */}
          <div className={cn(location.pathname.startsWith("/app/messages") ? "" : "p-4 sm:p-6 lg:p-8")}>
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}

function NavItem({ item, unread = 0, onNavigate }) {
  const showBadge = item.badge === "unread" && unread > 0;
  return (
    <NavLink
      to={item.to}
      end={item.end}
      onClick={onNavigate}
      className={({ isActive }) =>
        cn(
          "flex items-center gap-3 px-3 py-2.5 rounded-[var(--radius-md)] text-[13.5px] font-semibold transition-colors",
          isActive ? "bg-brand-50 text-brand-700" : "text-ink-600 hover:bg-ink-100 hover:text-ink-900",
        )
      }
    >
      <item.icon size={17} className="shrink-0" />
      <span className="flex-1 truncate">{item.label}</span>
      {showBadge && (
        <span className="bg-brand-600 text-white text-[10px] font-extrabold rounded-full min-w-5 h-5 px-1.5 grid place-items-center">
          {unread > 9 ? "9+" : unread}
        </span>
      )}
    </NavLink>
  );
}

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}
