export { messageTime } from "./format";

/** True when two timestamps fall on the same calendar day (local time). */
export function isSameDayAs(a, b) {
  return new Date(a).toDateString() === new Date(b).toDateString();
}

/**
 * The other participant in a 1:1 conversation, from the current user's
 * perspective. Conversations always have exactly one student and one tutor.
 */
export function counterpartOf(conversation, myId) {
  if (!conversation) return null;
  return conversation.student_id === myId ? conversation.tutor : conversation.student;
}
