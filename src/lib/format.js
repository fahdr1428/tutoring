import { format, formatDistanceToNow, isToday, isTomorrow, isYesterday, differenceInMinutes } from "date-fns";

/** £27.50 from 2750. Money is stored in pence everywhere — never floats. */
export function money(pence, { currency = "GBP", showPence = "auto" } = {}) {
  if (pence == null) return "—";
  const value = pence / 100;
  const wantsPence = showPence === true || (showPence === "auto" && pence % 100 !== 0);
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: currency.toUpperCase(),
    minimumFractionDigits: wantsPence ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(value);
}

export const toDate = (value) => (value instanceof Date ? value : new Date(value));

/** "Thu 4 Sept" */
export const shortDate = (value) => format(toDate(value), "EEE d MMM");

/** "4 September 2025" */
export const longDate = (value) => format(toDate(value), "d MMMM yyyy");

/** "4:30 pm" */
export const timeOfDay = (value) => format(toDate(value), "h:mm aaa");

/** "Today at 4:30 pm" / "Thu 4 Sept at 4:30 pm" — what a session card shows. */
export function sessionWhen(value) {
  const d = toDate(value);
  const time = timeOfDay(d);
  if (isToday(d)) return `Today at ${time}`;
  if (isTomorrow(d)) return `Tomorrow at ${time}`;
  if (isYesterday(d)) return `Yesterday at ${time}`;
  return `${shortDate(d)} at ${time}`;
}

/** "in 2 hours" / "3 days ago" */
export const relative = (value) => formatDistanceToNow(toDate(value), { addSuffix: true });

/** Chat bubble timestamps: time today, weekday this week, date beyond. */
export function messageTime(value) {
  const d = toDate(value);
  if (isToday(d)) return timeOfDay(d);
  if (isYesterday(d)) return `Yesterday ${timeOfDay(d)}`;
  const daysAgo = (Date.now() - d.getTime()) / 86_400_000;
  if (daysAgo < 7) return format(d, "EEE HH:mm");
  return format(d, "d MMM HH:mm");
}

/** "1h 30m" from minutes. */
export function duration(minutes) {
  if (!minutes) return "—";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return [h && `${h}h`, m && `${m}m`].filter(Boolean).join(" ");
}

/**
 * A session's live window: joinable from 10 minutes before the start until 15
 * minutes after it ends, so nobody is locked out by a slow clock.
 */
export function joinWindow(booking) {
  if (!booking?.starts_at) return { canJoin: false, isLive: false, minutesUntil: null };
  const start = toDate(booking.starts_at);
  const end = booking.ends_at ? toDate(booking.ends_at) : new Date(start.getTime() + 60 * 60_000);
  const now = new Date();
  const minutesUntil = differenceInMinutes(start, now);
  const isLive = now >= start && now <= end;
  const canJoin =
    ["upcoming", "confirmed", "in_progress"].includes(booking.status) &&
    minutesUntil <= 10 &&
    now <= new Date(end.getTime() + 15 * 60_000);
  return { canJoin, isLive, minutesUntil, start, end };
}

/** "Fahd R." — keeps student surnames off public-facing surfaces. */
export function shortName(fullName = "") {
  const parts = String(fullName).trim().split(/\s+/).filter(Boolean);
  if (parts.length < 2) return parts[0] || "";
  return `${parts[0]} ${parts[parts.length - 1][0]}.`;
}

export function firstName(fullName = "") {
  return String(fullName).trim().split(/\s+/)[0] || "";
}

/** The browser's IANA timezone, used to warn about cross-timezone bookings. */
export function browserTimezone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/London";
  } catch {
    return "Europe/London";
  }
}

export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const WEEKDAYS_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** "16:00:00" → "4:00 pm" for availability editors. */
export function prettyTime(sqlTime) {
  if (!sqlTime) return "";
  const [h, m] = String(sqlTime).split(":");
  const hour = Number(h);
  const suffix = hour >= 12 ? "pm" : "am";
  const display = hour % 12 === 0 ? 12 : hour % 12;
  return `${display}:${m} ${suffix}`;
}
