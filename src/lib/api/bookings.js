import { supabase } from "../supabase";

const BOOKING_SELECT = `
  *,
  student:profiles!bookings_student_id_fkey ( id, full_name, email, avatar_url, timezone, year_group ),
  tutor:profiles!bookings_tutor_id_fkey     ( id, full_name, email, avatar_url, timezone )
`;

/**
 * Every booking the caller can see. RLS scopes it automatically: a student
 * gets their own, a tutor gets the ones assigned to them.
 */
export async function listMyBookings({ from, to, statuses } = {}) {
  let query = supabase.from("bookings").select(BOOKING_SELECT).order("starts_at", { ascending: true });
  if (from) query = query.gte("starts_at", new Date(from).toISOString());
  if (to) query = query.lte("starts_at", new Date(to).toISOString());
  if (statuses?.length) query = query.in("status", statuses);

  const { data, error } = await query;
  if (error) throw error;
  return data || [];
}

export async function getBooking(id) {
  const { data, error } = await supabase.from("bookings").select(BOOKING_SELECT).eq("id", id).maybeSingle();
  if (error) throw error;
  return data;
}

/**
 * Free slots for a tutor, computed in the database (see get_available_slots in
 * 0002_scheduling.sql). Returns ISO strings so they can be compared directly.
 */
export async function getAvailableSlots({ tutorId, from, to, durationMinutes = 60 }) {
  const { data, error } = await supabase.rpc("get_available_slots", {
    p_tutor_id: tutorId,
    p_from: toDateOnly(from),
    p_to: toDateOnly(to),
    p_duration_minutes: durationMinutes,
  });
  if (error) throw error;
  return (data || []).map((row) => ({
    start: row.slot_start,
    end: row.slot_end,
  }));
}

const toDateOnly = (value) => {
  const d = value instanceof Date ? value : new Date(value);
  return d.toISOString().slice(0, 10);
};

/**
 * Book a session. The whole thing (slot re-check, credit deduction, insert)
 * happens inside one database transaction so two students can't take the same
 * slot and nobody is charged for a booking that failed.
 */
export async function bookSession({ tutorId, startsAt, subject, level, goals, durationMinutes = 60 }) {
  const { data, error } = await supabase.rpc("book_session", {
    p_tutor_id: tutorId,
    p_starts_at: new Date(startsAt).toISOString(),
    p_subject: subject,
    p_level: level || null,
    p_goals: goals || null,
    p_duration_minutes: durationMinutes,
  });
  if (error) throw error;
  return data;
}

export async function cancelBooking(bookingId, reason) {
  const { data, error } = await supabase.rpc("cancel_booking", {
    p_booking_id: bookingId,
    p_reason: reason || null,
  });
  if (error) throw error;
  return data;
}

export async function updateBooking(id, fields) {
  const { data, error } = await supabase.from("bookings").update(fields).eq("id", id).select(BOOKING_SELECT).single();
  if (error) throw error;
  return data;
}

/** Marks who has arrived, so the other side can see "your tutor is waiting". */
export async function markJoined(bookingId, role) {
  const field = role === "tutor" ? "tutor_joined_at" : "student_joined_at";
  const { error } = await supabase
    .from("bookings")
    .update({ [field]: new Date().toISOString(), status: "in_progress" })
    .eq("id", bookingId);
  if (error) throw error;
}

/** Live updates to any booking involving this user. Returns an unsubscribe fn. */
export function subscribeToBookings(userId, onChange) {
  const channel = supabase
    .channel(`bookings:${userId}`)
    .on("postgres_changes", { event: "*", schema: "public", table: "bookings" }, (payload) => {
      const row = payload.new || payload.old;
      if (row?.student_id === userId || row?.tutor_id === userId) onChange(payload);
    })
    .subscribe();
  return () => supabase.removeChannel(channel);
}

// ---------------------------------------------------------------------------
//  AVAILABILITY (tutor-side editing)
// ---------------------------------------------------------------------------
export async function listAvailability(tutorId) {
  const { data, error } = await supabase
    .from("availability_rules")
    .select("*")
    .eq("tutor_id", tutorId)
    .order("weekday")
    .order("start_time");
  if (error) throw error;
  return data || [];
}

export async function addAvailabilityRule({ tutorId, weekday, startTime, endTime }) {
  const { data, error } = await supabase
    .from("availability_rules")
    .insert({ tutor_id: tutorId, weekday, start_time: startTime, end_time: endTime })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteAvailabilityRule(id) {
  const { error } = await supabase.from("availability_rules").delete().eq("id", id);
  if (error) throw error;
}

export async function listTimeOff(tutorId) {
  const { data, error } = await supabase
    .from("availability_exceptions")
    .select("*")
    .eq("tutor_id", tutorId)
    .gte("exception_date", new Date().toISOString().slice(0, 10))
    .order("exception_date");
  if (error) throw error;
  return data || [];
}

export async function addTimeOff({ tutorId, date, reason }) {
  const { data, error } = await supabase
    .from("availability_exceptions")
    .upsert(
      { tutor_id: tutorId, exception_date: date, is_available: false, reason },
      { onConflict: "tutor_id,exception_date" },
    )
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function removeTimeOff(id) {
  const { error } = await supabase.from("availability_exceptions").delete().eq("id", id);
  if (error) throw error;
}

// ---------------------------------------------------------------------------
//  SESSION NOTES
// ---------------------------------------------------------------------------
export async function saveSessionNotes({ bookingId, tutorId, summary, homework, topics, confidence }) {
  const { data, error } = await supabase
    .from("session_notes")
    .upsert(
      {
        booking_id: bookingId,
        tutor_id: tutorId,
        summary,
        homework,
        topics: topics || [],
        confidence: confidence || null,
      },
      { onConflict: "booking_id" },
    )
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function getSessionNotes(bookingId) {
  const { data, error } = await supabase.from("session_notes").select("*").eq("booking_id", bookingId).maybeSingle();
  if (error) throw error;
  return data;
}
