import { useEffect } from "react";
import { useLocation } from "react-router-dom";

/**
 * Browsers keep the scroll position across client-side navigations, which makes
 * a new page appear to open halfway down. Reset on every path change — but not
 * inside the app shell, where panes manage their own scrolling.
 */
export default function ScrollToTop() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (pathname.startsWith("/app")) return;

    if (hash) {
      const el = document.querySelector(hash);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: "instant" in window ? "instant" : "auto" });
  }, [pathname, hash]);

  return null;
}
