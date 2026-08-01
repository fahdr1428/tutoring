import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { Menu, X, LayoutDashboard } from "lucide-react";
import { Logo } from "../brand/Logo";
import { Button } from "../ui";
import { useAuth } from "../../lib/auth";
import { cn } from "../../lib/cn";

const LINKS = [
  { to: "/tutors", label: "Tutors" },
  { to: "/subjects", label: "Subjects" },
  { to: "/pricing", label: "Pricing" },
  { to: "/how-it-works", label: "How it works" },
  { to: "/results", label: "Results" },
  { to: "/about", label: "About" },
];

export default function MarketingNav() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { user } = useAuth();
  const { pathname } = useLocation();

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:bg-brand-600 focus:text-white focus:px-4 focus:py-2 focus:rounded-lg"
      >
        Skip to content
      </a>

      <header
        className={cn(
          "fixed top-0 inset-x-0 z-50 transition-all duration-300",
          scrolled ? "glass border-b border-line/70 shadow-[var(--shadow-xs)]" : "bg-transparent",
        )}
      >
        <nav className="container-page flex items-center justify-between h-16 md:h-[68px]" aria-label="Main">
          <Logo size={28} />

          <div className="hidden lg:flex items-center gap-1">
            {LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  cn(
                    "px-3.5 py-2 rounded-[var(--radius-sm)] text-[13px] font-semibold transition-colors",
                    isActive ? "text-brand-700 bg-brand-50" : "text-ink-600 hover:text-ink-900 hover:bg-ink-100/70",
                  )
                }
              >
                {link.label}
              </NavLink>
            ))}
          </div>

          <div className="hidden lg:flex items-center gap-2">
            {user ? (
              <Button to="/app" size="sm" variant="dark">
                <LayoutDashboard size={15} /> Dashboard
              </Button>
            ) : (
              <>
                <Button to="/login" size="sm" variant="ghost">
                  Sign in
                </Button>
                <Button to="/signup" size="sm">
                  Get started
                </Button>
              </>
            )}
          </div>

          <button
            className="lg:hidden -mr-2 p-2 text-ink-900"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
          >
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </nav>
      </header>

      {/* Mobile drawer */}
      {open && (
        <div className="lg:hidden fixed inset-0 z-40 pt-16 bg-paper animate-[fade-in_0.18s_ease]">
          <div className="container-page py-6 flex flex-col gap-1">
            {LINKS.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className="py-3.5 text-lg font-display font-extrabold tracking-tight border-b border-line"
              >
                {link.label}
              </Link>
            ))}
            <div className="flex flex-col gap-2.5 pt-6">
              {user ? (
                <Button to="/app" size="lg" fullWidth>
                  Go to dashboard
                </Button>
              ) : (
                <>
                  <Button to="/signup" size="lg" fullWidth>
                    Get started
                  </Button>
                  <Button to="/login" size="lg" variant="outline" fullWidth>
                    Sign in
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
