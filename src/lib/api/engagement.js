import { supabase } from "../supabase";

// ---------------------------------------------------------------------------
//  NOTIFICATIONS
// ---------------------------------------------------------------------------
export async function listNotifications({ limit = 25 } = {}) {
  const { data, error } = await supabase
    .from("notifications")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data || [];
}

export async function markNotificationRead(id) {
  const { error } = await supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("id", id);
  if (error) throw error;
}

export async function markAllNotificationsRead(userId) {
  const { error } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("user_id", userId)
    .is("read_at", null);
  if (error) throw error;
}

export function subscribeToNotifications(userId, onInsert) {
  const channel = supabase
    .channel(`notifications:${userId}`)
    .on(
      "postgres_changes",
      { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` },
      (payload) => onInsert(payload.new),
    )
    .subscribe();
  return () => supabase.removeChannel(channel);
}

// ---------------------------------------------------------------------------
//  RESOURCES
// ---------------------------------------------------------------------------
export async function listResources() {
  const { data, error } = await supabase
    .from("resources")
    .select("*, tutor:profiles!resources_tutor_id_fkey(id, full_name, avatar_url)")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function addResource({ tutorId, studentId, title, description, url, kind, subject }) {
  const { data, error } = await supabase
    .from("resources")
    .insert({
      tutor_id: tutorId,
      student_id: studentId || null,
      title,
      description: description || null,
      url,
      kind: kind || "link",
      subject: subject || null,
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteResource(id) {
  const { error } = await supabase.from("resources").delete().eq("id", id);
  if (error) throw error;
}

// ---------------------------------------------------------------------------
//  REVIEWS
// ---------------------------------------------------------------------------
/** Public reviews for the marketing results page. */
export async function listPublicReviews({ limit = 12 } = {}) {
  const { data, error } = await supabase
    .from("reviews")
    .select("id, rating, comment, outcome, created_at, tutor:profiles!reviews_tutor_id_fkey(full_name)")
    .eq("is_public", true)
    .not("comment", "is", null)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data || [];
}

export async function submitReview({ bookingId, studentId, tutorId, rating, comment, outcome }) {
  const { data, error } = await supabase
    .from("reviews")
    .upsert(
      {
        booking_id: bookingId,
        student_id: studentId,
        tutor_id: tutorId,
        rating,
        comment: comment || null,
        outcome: outcome || null,
      },
      { onConflict: "booking_id" },
    )
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function getReviewForBooking(bookingId) {
  const { data, error } = await supabase.from("reviews").select("*").eq("booking_id", bookingId).maybeSingle();
  if (error) throw error;
  return data;
}
