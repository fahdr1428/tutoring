import { Outlet, Link } from "react-router-dom";
import { Star, ShieldCheck } from "lucide-react";
import { Logo } from "../brand/Logo";
import { STATS } from "../../lib/content";

/**
 * Split layout: the form on the left, a piece of reassurance on the right.
 * The right panel is hidden on mobile so the form gets the whole screen.
 */
export default function AuthLayout() {
  return (
    <div className="min-h-screen grid lg:grid-cols-[1fr_44%] bg-paper">
      <div className="flex flex-col px-5 py-8 sm:px-10 lg:px-16">
        <header className="flex items-center justify-between mb-10">
          <Logo size={28} />
          <Link to="/" className="text-[13px] font-semibold text-ink-500 hover:text-ink-900">
            ← Back to site
          </Link>
        </header>

        <div className="flex-1 flex items-center">
          <div className="w-full max-w-[400px] mx-auto lg:mx-0">
            <Outlet />
          </div>
        </div>

        <footer className="text-[12px] text-ink-400 mt-10 flex flex-wrap gap-x-5 gap-y-1">
          <Link to="/legal/terms" className="hover:text-ink-700">
            Terms
          </Link>
          <Link to="/legal/privacy" className="hover:text-ink-700">
            Privacy
          </Link>
          <span>© {new Date().getFullYear()} Elevate</span>
        </footer>
      </div>

      <aside className="hidden lg:flex flex-col justify-between bg-ink-900 text-white p-12 grid-texture relative overflow-hidden">
        <div className="absolute -top-32 -right-24 size-96 rounded-full bg-brand-600/25 blur-[90px]" />

        <div className="relative">
          <span className="eyebrow eyebrow-dark">Student success platform</span>
          <h2 className="text-white text-[clamp(1.6rem,2.6vw,2.3rem)] mt-6 leading-[1.15]">
            Booking, the classroom and your tutor — all behind one login.
          </h2>
        </div>

        <div className="relative space-y-6">
          <blockquote className="border-l-2 border-brand-500 pl-5">
            <div className="flex gap-0.5 mb-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} size={13} className="fill-amber-400 text-amber-400" />
              ))}
            </div>
            <p className="text-[14px] text-ink-300 leading-relaxed mb-3">
              "Went from a D to an A* in A-Level Maths. It completely changed how I approach the subject."
            </p>
            <footer className="text-[12px] text-ink-500 font-semibold">Aisha K. · A-Level Maths</footer>
          </blockquote>

          <div className="grid grid-cols-2 gap-5 pt-6 border-t border-ink-800">
            {STATS.slice(0, 4).map((s) => (
              <div key={s.label}>
                <div className="font-display font-extrabold text-2xl text-brand-400 tracking-[-0.04em]">{s.value}</div>
                <div className="text-[11px] text-ink-500 mt-0.5">{s.label}</div>
              </div>
            ))}
          </div>

          <p className="flex items-center gap-2 text-[12px] text-ink-500">
            <ShieldCheck size={14} className="text-brand-400" />
            Your data is protected at the database level, not just in the interface.
          </p>
        </div>
      </aside>
    </div>
  );
}
