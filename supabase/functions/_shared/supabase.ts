import { createClient, type SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2.111.0";
import { bearerToken, requireEnv } from "./http.ts";

/**
 * Service-role client. Bypasses RLS entirely, so anything using it MUST
 * re-check permissions by hand (see `requireUser` + the membership checks in
 * each function).
 */
export function adminClient(): SupabaseClient {
  return createClient(requireEnv("SUPABASE_URL"), requireEnv("SUPABASE_SERVICE_ROLE_KEY"), {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

export type CallerUser = { id: string; email?: string };

/**
 * Verify the caller's JWT and return their user record.
 *
 * We validate the raw token with the service-role client rather than
 * forwarding headers to an anon client: projects using the newer
 * `sb_publishable_` keys reject the forwarded-header approach with a
 * confusing 401.
 */
export async function requireUser(req: Request, admin: SupabaseClient): Promise<CallerUser> {
  const token = bearerToken(req);
  if (!token) throw new HttpError(401, "You need to be signed in.");

  const { data, error } = await admin.auth.getUser(token);
  if (error || !data?.user) throw new HttpError(401, "Your session has expired. Please sign in again.");

  return { id: data.user.id, email: data.user.email ?? undefined };
}

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
