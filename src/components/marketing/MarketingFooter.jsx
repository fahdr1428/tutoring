import { Link } from "react-router-dom";
import { Mail, MapPin, Clock } from "lucide-react";
import { Logo } from "../brand/Logo";
import { COMPANY } from "../../lib/content";

const COLUMNS = [
  {
    title: "Learn",
    links: [
      ["Subjects", "/subjects"],
      ["Our tutors", "/tutors"],
      ["How it works", "/how-it-works"],
      ["Pricing", "/pricing"],
    ],
  },
  {
    title: "Beyond the syllabus",
    links: [
      ["University applications", "/university"],
      ["CV & career coaching", "/career"],
      ["Student results", "/results"],
      ["FAQ", "/faq"],
    ],
  },
  {
    title: "Company",
    links: [
      ["About Elevate", "/about"],
      ["Contact us", "/contact"],
      ["Terms of service", "/legal/terms"],
      ["Privacy policy", "/legal/privacy"],
    ],
  },
];

export default function MarketingFooter() {
  return (
    <footer className="bg-ink-900 text-white pt-16 pb-8 grid-texture">
      <div className="container-page">
        <div className="grid gap-10 md:grid-cols-[1.4fr_repeat(3,1fr)] mb-12">
          <div>
            <Logo size={30} light />
            <p className="text-sm text-ink-400 leading-relaxed mt-4 max-w-xs">{COMPANY.tagline}</p>
            <ul className="mt-6 space-y-2.5 text-[13px] text-ink-400">
              <li className="flex items-center gap-2.5">
                <Mail size={14} className="text-brand-400" />
                <a href={`mailto:${COMPANY.email}`} className="hover:text-white transition-colors">
                  {COMPANY.email}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <MapPin size={14} className="text-brand-400" />
                {COMPANY.city}
              </li>
              <li className="flex items-center gap-2.5">
                <Clock size={14} className="text-brand-400" />
                Replies {COMPANY.responseTime}
              </li>
            </ul>
          </div>

          {COLUMNS.map((col) => (
            <div key={col.title}>
              <h3 className="font-display text-[11px] uppercase tracking-[0.12em] text-ink-500 mb-4">{col.title}</h3>
              <ul className="space-y-2.5">
                {col.links.map(([label, to]) => (
                  <li key={to}>
                    <Link to={to} className="text-[13px] text-ink-300 hover:text-white transition-colors">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="border-t border-ink-800 pt-6 flex flex-col sm:flex-row gap-3 items-center justify-between text-[12px] text-ink-500">
          <p>
            © {new Date().getFullYear()} {COMPANY.name}. All rights reserved.
          </p>
          <p>Built for students who want more than a passing grade.</p>
        </div>
      </div>
    </footer>
  );
}
