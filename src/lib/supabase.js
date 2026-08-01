import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

/**
 * Whether the backend is wired up. The marketing site must render for a
 * visitor even if env vars are missing on a fresh clone or a preview deploy —
 * so instead of throwing at import time (which blanks the whole app), we flag
 * it and let the signed-in area show a clear "not configured" message.
 */
export const isSupabaseConfigured = Boolean(url && anonKey);

if (!isSupabaseConfigured && import.meta.env.DEV) {
  console.warn(
    "[Elevate] Missing VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY.\n" +
      "Copy .env.example to .env and fill them in (Supabase → Project Settings → API).\n" +
      "The marketing pages will still render; sign-in and the dashboard will not.",
  );
}

export const supabase = createClient(url || "https://placeholder.supabase.co", anonKey || "public-anon-key", {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    flowType: "pkce",
  },
  global: {
    headers: { "x-application-name": "elevate-web" },
  },
});

/**
 * Supabase surfaces Postgres errors verbatim ("new row violates row-level
 * security policy..."). Those are useless to a 16-year-old student, so map the
 * ones we deliberately raise to plain English and keep the rest as a fallback.
 */
export function friendlyError(error) {
  if (!error) return null;
  const raw = error.message || String(error);

  if (/Failed to fetch|NetworkError|ERR_INTERNET/i.test(raw))
    return "Can't reach the server. Check your connection and try again.";
  if (/Invalid login credentials/i.test(raw)) return "That email and password don't match. Please try again.";
  if (/Email not confirmed/i.test(raw)) return "Please confirm your email address first — check your inbox.";
  if (/User already registered/i.test(raw)) return "There's already an account with that email. Try signing in.";
  if (/Password should be at least/i.test(raw)) return "Please choose a password of at least 8 characters.";
  if (/rate limit|too many requests/i.test(raw)) return "Too many attempts. Please wait a minute and try again.";
  if (/bookings_no_double_booking|slot has just been taken/i.test(raw))
    return "That slot has just been taken. Please pick another time.";
  if (/row-level security/i.test(raw)) return "You don't have permission to do that.";
  if (/violates foreign key/i.test(raw)) return "Something referenced here no longer exists. Please refresh and retry.";

  return raw;
}
