/**
 * Tiny class-name joiner. Filters out false/null/undefined so conditional
 * classes read cleanly: cn("btn", isActive && "btn-active").
 */
export function cn(...parts) {
  return parts.filter(Boolean).join(" ");
}
