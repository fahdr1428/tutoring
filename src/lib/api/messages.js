import { supabase } from "../supabase";

/**
 * The signed-in user's inbox. One row per conversation, newest activity first,
 * with the other participant's profile attached for the list UI.
 */
export async function listConversations() {
  const { data, error } = await supabase
    .from("conversations")
    .select(
      `
      *,
      student:profiles!conversations_student_id_fkey ( id, full_name, avatar_url, email, role ),
      tutor:profiles!conversations_tutor_id_fkey     ( id, full_name, avatar_url, email, role )
    `,
    )
    .order("last_message_at", { ascending: false, nullsFirst: false });
  if (error) throw error;
  return data || [];
}

/** { [conversationId]: unreadCount } for inbox badges. */
export async function getUnreadCounts() {
  const { data, error } = await supabase.rpc("my_unread_counts");
  if (error) throw error;
  return Object.fromEntries((data || []).map((row) => [row.conversation_id, row.unread]));
}

/** Opens the thread with a person, creating it on first contact. */
export async function openConversation({ studentId, tutorId }) {
  const { data, error } = await supabase.rpc("get_or_create_conversation", {
    p_student_id: studentId,
    p_tutor_id: tutorId,
  });
  if (error) throw error;
  return data; // conversation id
}

/** Newest `limit` messages, returned oldest-first for rendering. */
export async function listMessages(conversationId, { limit = 60, before } = {}) {
  let query = supabase
    .from("messages")
    .select("*")
    .eq("conversation_id", conversationId)
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (before) query = query.lt("created_at", before);

  const { data, error } = await query;
  if (error) throw error;
  return (data || []).reverse();
}

export async function sendMessage({ conversationId, senderId, body, kind = "text", attachmentUrl, attachmentName }) {
  const { data, error } = await supabase
    .from("messages")
    .insert({
      conversation_id: conversationId,
      sender_id: senderId,
      body,
      kind,
      attachment_url: attachmentUrl || null,
      attachment_name: attachmentName || null,
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function markRead(conversationId) {
  const { error } = await supabase.rpc("mark_conversation_read", { p_conversation_id: conversationId });
  if (error) throw error;
}

export async function deleteMessage(id) {
  const { error } = await supabase.from("messages").update({ deleted_at: new Date().toISOString() }).eq("id", id);
  if (error) throw error;
}

/**
 * Live thread. Combines two Supabase realtime features:
 *  - postgres_changes for durable message inserts
 *  - broadcast + presence for ephemeral typing/online state, which should
 *    never touch the database.
 *
 * Returns { unsubscribe, setTyping }.
 */
export function subscribeToConversation(conversationId, { onMessage, onTyping, onPresence, userId, userName } = {}) {
  const channel = supabase.channel(`conversation:${conversationId}`, {
    config: { presence: { key: userId || "anon" } },
  });

  channel
    .on(
      "postgres_changes",
      { event: "INSERT", schema: "public", table: "messages", filter: `conversation_id=eq.${conversationId}` },
      (payload) => onMessage?.(payload.new),
    )
    .on(
      "postgres_changes",
      { event: "UPDATE", schema: "public", table: "messages", filter: `conversation_id=eq.${conversationId}` },
      (payload) => onMessage?.(payload.new, { updated: true }),
    )
    .on("broadcast", { event: "typing" }, ({ payload }) => {
      if (payload?.userId !== userId) onTyping?.(payload);
    })
    .on("presence", { event: "sync" }, () => {
      onPresence?.(channel.presenceState());
    })
    .subscribe(async (status) => {
      if (status === "SUBSCRIBED" && userId) {
        await channel.track({ userId, userName, onlineAt: new Date().toISOString() });
      }
    });

  let typingTimer = null;
  const setTyping = (isTyping) => {
    channel.send({
      type: "broadcast",
      event: "typing",
      payload: { userId, userName, isTyping },
    });
    clearTimeout(typingTimer);
    // Fail safe: always retract the indicator so it can't stick on.
    if (isTyping) {
      typingTimer = setTimeout(() => {
        channel.send({ type: "broadcast", event: "typing", payload: { userId, userName, isTyping: false } });
      }, 4000);
    }
  };

  return {
    setTyping,
    unsubscribe: () => {
      clearTimeout(typingTimer);
      supabase.removeChannel(channel);
    },
  };
}

/** Fires whenever any of the user's conversations changes — drives the inbox badge. */
export function subscribeToInbox(userId, onChange) {
  const channel = supabase
    .channel(`inbox:${userId}`)
    .on("postgres_changes", { event: "*", schema: "public", table: "conversations" }, (payload) => {
      const row = payload.new || payload.old;
      if (row?.student_id === userId || row?.tutor_id === userId) onChange(payload);
    })
    .subscribe();
  return () => supabase.removeChannel(channel);
}
