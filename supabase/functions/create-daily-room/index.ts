// ============================================================================
//  create-daily-room
//
//  Returns a private Daily room plus a short-lived meeting token for the
//  caller. Two things matter here:
//
//   1. The room is PRIVATE. A public room URL is a permanent open door — if it
//      leaks, anyone can walk into a lesson with a child. Private rooms can
//      only be entered with a signed token, which this function mints per user
//      and expires shortly after the lesson ends.
//   2. The Daily API key never leaves the server.
//
//  Secrets required:
//    DAILY_API_KEY               (set manually)
//    SUPABASE_URL                (auto)
//    SUPABASE_SERVICE_ROLE_KEY   (auto)
//
//  Deploy:  supabase functions deploy create-daily-room
// ============================================================================

import { json, preflight, requireEnv } from "../_shared/http.ts";
import { adminClient, requireUser, HttpError } from "../_shared/supabase.ts";

const DAILY_API = "https://api.daily.co/v1";

Deno.serve(async (req) => {
  const pre = preflight(req);
  if (pre) return pre;

  try {
    const admin = adminClient();
    const user = await requireUser(req, admin);

    const { bookingId } = await req.json().catch(() => ({}));
    if (!bookingId) throw new HttpError(400, "bookingId is required.");

    // Service role bypasses RLS, so membership is checked explicitly.
    const { data: booking, error } = await admin
      .from("bookings")
      .select("id, student_id, tutor_id, subject, starts_at, ends_at, status, daily_room_url, daily_room_name")
      .eq("id", bookingId)
      .maybeSingle();

    if (error) throw new HttpError(500, error.message);
    if (!booking) throw new HttpError(404, "That session no longer exists.");

    const isTutor = booking.tutor_id === user.id;
    const isStudent = booking.student_id === user.id;
    if (!isTutor && !isStudent) throw new HttpError(403, "You're not part of this session.");
    if (booking.status === "cancelled") throw new HttpError(409, "This session was cancelled.");

    // Time gate, enforced server-side as well as in the UI: joinable from ten
    // minutes before the start until thirty minutes after the end.
    const startsAt = new Date(booking.starts_at).getTime();
    const endsAt = booking.ends_at ? new Date(booking.ends_at).getTime() : startsAt + 60 * 60_000;
    const now = Date.now();
    if (now < startsAt - 10 * 60_000) throw new HttpError(403, "The classroom opens ten minutes before the start.");
    if (now > endsAt + 30 * 60_000) throw new HttpError(410, "This session has finished.");

    const dailyKey = requireEnv("DAILY_API_KEY");
    const roomExpiry = Math.floor(endsAt / 1000) + 30 * 60; // room dies 30 min after the lesson

    let roomUrl = booking.daily_room_url;
    let roomName = booking.daily_room_name;

    if (!roomUrl || !roomName) {
      roomName = `elevate-${String(bookingId).slice(0, 8)}-${Date.now().toString(36)}`;

      const created = await fetch(`${DAILY_API}/rooms`, {
        method: "POST",
        headers: { Authorization: `Bearer ${dailyKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          name: roomName,
          privacy: "private",
          properties: {
            exp: roomExpiry,
            eject_at_room_exp: true,
            enable_screenshare: true,
            enable_chat: false, // Elevate provides its own chat, kept with the thread
            enable_knocking: false, // tokens already gate entry
            start_video_off: false,
            start_audio_off: false,
            max_participants: 4, // student, tutor, and room for a parent or observer
          },
        }),
      });

      if (!created.ok) {
        const detail = await created.text();
        console.error("Daily room creation failed:", detail);
        throw new HttpError(502, "The video service couldn't create the room. Please try again in a moment.");
      }

      const room = await created.json();
      roomUrl = room.url;
      roomName = room.name;

      await admin.from("bookings").update({ daily_room_url: roomUrl, daily_room_name: roomName }).eq("id", bookingId);
    }

    // Per-user meeting token. The tutor is the owner, so only they can eject
    // someone or end the call for everyone.
    const { data: profile } = await admin.from("profiles").select("full_name").eq("id", user.id).maybeSingle();

    const tokenResponse = await fetch(`${DAILY_API}/meeting-tokens`, {
      method: "POST",
      headers: { Authorization: `Bearer ${dailyKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        properties: {
          room_name: roomName,
          user_name: profile?.full_name || (isTutor ? "Tutor" : "Student"),
          user_id: user.id,
          is_owner: isTutor,
          exp: roomExpiry,
          enable_screenshare: true,
        },
      }),
    });

    if (!tokenResponse.ok) {
      const detail = await tokenResponse.text();
      console.error("Daily token creation failed:", detail);
      throw new HttpError(502, "The video service couldn't authorise you for this room.");
    }

    const { token } = await tokenResponse.json();

    return json(req, { url: roomUrl, name: roomName, token, isOwner: isTutor });
  } catch (e) {
    const status = e instanceof HttpError ? e.status : 500;
    if (status >= 500) console.error("create-daily-room:", e);
    return json(req, { error: e instanceof HttpError ? e.message : "Something went wrong opening the classroom." }, status);
  }
});
