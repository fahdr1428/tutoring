import { useEffect } from "react";

/**
 * Sets the document title and meta description per route. A single-page app
 * has one index.html, so without this every page would share the home page's
 * title in browser tabs, bookmarks and link previews.
 */
export function usePageMeta({ title, description, noIndex = false } = {}) {
  useEffect(() => {
    const previousTitle = document.title;
    if (title) document.title = title;

    const restore = [];

    if (description) {
      restore.push(setMeta("name", "description", description));
      restore.push(setMeta("property", "og:description", description));
    }
    if (title) {
      restore.push(setMeta("property", "og:title", title));
    }
    if (noIndex) {
      restore.push(setMeta("name", "robots", "noindex,nofollow"));
    }

    setCanonical(window.location.origin + window.location.pathname);

    return () => {
      document.title = previousTitle;
      restore.forEach((fn) => fn?.());
    };
  }, [title, description, noIndex]);
}

function setMeta(attr, key, value) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  const created = !el;
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  const previous = el.getAttribute("content");
  el.setAttribute("content", value);

  return () => {
    if (created) el.remove();
    else if (previous != null) el.setAttribute("content", previous);
  };
}

function setCanonical(href) {
  let link = document.head.querySelector('link[rel="canonical"]');
  if (!link) {
    link = document.createElement("link");
    link.rel = "canonical";
    document.head.appendChild(link);
  }
  link.href = href;
}
