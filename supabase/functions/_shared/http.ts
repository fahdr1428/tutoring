// Shared helpers for every Edge Function: CORS, JSON responses and caller
// identification. Keeping these in one place means a security fix lands
// everywhere at once.

/**
 * ALLOWED_ORIGINS is a comma-separated list set as a Supabase secret, e.g.
 *   supabase secrets set ALLOWED_ORIGINS="https://elevate.vercel.app,http://localhost:5173"
 * If it isn't set we fall back to "*", which is fine for these functions
 * because every one of them independently verifies the caller's JWT — the
 * browser's origin is never what grants access.
 */
const allowList = (Deno.env.get("ALLOWED_ORIGINS") || "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

export function corsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get("Origin") || "";
  const allowed = allowList.length === 0 ? "*" : allowList.includes(origin) ? origin : allowList[0];

  return {
    "Access-Control-Allow-Origin": allowed,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

export function json(req: Request, body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(req), "Content-Type": "application/json" },
  });
}

export function preflight(req: Request): Response | null {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders(req) });
  return null;
}

/** Pull the raw bearer token out of the Authorization header. */
export function bearerToken(req: Request): string | null {
  const header = req.headers.get("Authorization") || "";
  const token = header.replace(/^Bearer\s+/i, "").trim();
  return token || null;
}

export function requireEnv(name: string): string {
  const value = Deno.env.get(name);
  if (!value) throw new Error(`Missing required secret: ${name}. Set it with \`supabase secrets set ${name}=...\`.`);
  return value;
}
