import { supabase } from "../supabase";

/**
 * Public tutor directory. Joins the tutor's public profile record onto their
 * base profile. Readable without a session — the marketing site uses it.
 */
export async function listTutors({ publishedOnly = true } = {}) {
  let query = supabase
    .from("tutor_profiles")
    .select(
      `
      *,
      profile:profiles!tutor_profiles_id_fkey (
        id, full_name, email, avatar_url, bio, headline, timezone
      )
    `,
    )
    .order("display_order", { ascending: true });

  if (publishedOnly) query = query.eq("is_published", true);

  const { data, error } = await query;
  if (error) throw error;
  return (data || []).map(flattenTutor);
}

export async function getTutorBySlug(slug) {
  const { data, error } = await supabase
    .from("tutor_profiles")
    .select(
      `
      *,
      profile:profiles!tutor_profiles_id_fkey (
        id, full_name, email, avatar_url, bio, headline, timezone
      )
    `,
    )
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw error;
  return data ? flattenTutor(data) : null;
}

/** Merge the two tables into one flat object so components stay simple. */
function flattenTutor(row) {
  const { profile, ...tutor } = row;
  return {
    ...tutor,
    id: row.id,
    full_name: profile?.full_name || "Elevate tutor",
    email: profile?.email,
    avatar_url: profile?.avatar_url,
    bio: profile?.bio,
    headline: profile?.headline,
    timezone: profile?.timezone || "Europe/London",
  };
}

export async function updateProfile(userId, fields) {
  const { data, error } = await supabase
    .from("profiles")
    .update(fields)
    .eq("id", userId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateTutorProfile(userId, fields) {
  const { data, error } = await supabase
    .from("tutor_profiles")
    .update(fields)
    .eq("id", userId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

/** Distinct students a tutor has taught, newest booking first. */
export async function listMyStudents(tutorId) {
  const { data, error } = await supabase
    .from("bookings")
    .select("student_id, starts_at, subject, status, student:profiles!bookings_student_id_fkey(*)")
    .eq("tutor_id", tutorId)
    .order("starts_at", { ascending: false });
  if (error) throw error;

  const seen = new Map();
  for (const row of data || []) {
    if (!row.student) continue;
    const existing = seen.get(row.student_id);
    if (existing) {
      existing.sessionCount += 1;
      if (row.status === "completed") existing.completedCount += 1;
      continue;
    }
    seen.set(row.student_id, {
      ...row.student,
      lastSubject: row.subject,
      lastSessionAt: row.starts_at,
      sessionCount: 1,
      completedCount: row.status === "completed" ? 1 : 0,
    });
  }
  return [...seen.values()];
}
