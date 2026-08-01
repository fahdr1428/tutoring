import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Send, ArrowDown } from "lucide-react";
import { Avatar, Spinner, useToast } from "../ui";
import { useAuth } from "../../lib/auth";
import { listMessages, sendMessage, markRead, subscribeToConversation } from "../../lib/api/messages";
import { friendlyError } from "../../lib/supabase";
import { messageTime, isSameDayAs } from "../../lib/chat";
import { cn } from "../../lib/cn";

/**
 * A live conversation.
 *
 * Reused in two places — the Messages page and the classroom sidebar — so it
 * takes the conversation and the other participant as props and owns nothing
 * about layout beyond filling its container.
 *
 * Realtime plumbing:
 *  - new rows arrive over postgres_changes and are merged by id, which also
 *    reconciles the optimistic copy we rendered when the user hit send;
 *  - typing indicators travel over broadcast so they never touch the database.
 */
export function ChatThread({ conversation, other, onMessageSent, compact = false, className }) {
  const { profile } = useAuth();
  const toast = useToast();

  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [theyreTyping, setTheyreTyping] = useState(false);
  const [theyreOnline, setTheyreOnline] = useState(false);
  const [atBottom, setAtBottom] = useState(true);

  const scrollRef = useRef(null);
  const bottomRef = useRef(null);
  const channelRef = useRef(null);
  const conversationId = conversation?.id;

  const scrollToBottom = useCallback((behavior = "smooth") => {
    bottomRef.current?.scrollIntoView({ behavior, block: "end" });
  }, []);

  // Load history whenever the thread changes.
  useEffect(() => {
    if (!conversationId) return;
    let active = true;
    setLoading(true);
    listMessages(conversationId)
      .then((rows) => {
        if (!active) return;
        setMessages(rows);
        requestAnimationFrame(() => scrollToBottom("instant"));
      })
      .catch((e) => active && toast.error(friendlyError(e)))
      .finally(() => active && setLoading(false));

    markRead(conversationId).catch(() => {});

    return () => {
      active = false;
    };
  }, [conversationId, scrollToBottom, toast]);

  // Subscribe to live updates for this thread.
  useEffect(() => {
    if (!conversationId || !profile?.id) return;

    const channel = subscribeToConversation(conversationId, {
      userId: profile.id,
      userName: profile.full_name,
      onMessage: (row) => {
        setMessages((list) => {
          const index = list.findIndex((m) => m.id === row.id);
          if (index >= 0) {
            const next = [...list];
            next[index] = row;
            return next;
          }
          return [...list, row];
        });
        if (row.sender_id !== profile.id) {
          setTheyreTyping(false);
          markRead(conversationId).catch(() => {});
        }
      },
      onTyping: (payload) => setTheyreTyping(Boolean(payload?.isTyping)),
      onPresence: (state) => {
        const others = Object.keys(state || {}).filter((key) => key !== profile.id);
        setTheyreOnline(others.length > 0);
      },
    });

    channelRef.current = channel;
    return () => {
      channel.unsubscribe();
      channelRef.current = null;
    };
  }, [conversationId, profile?.id, profile?.full_name]);

  // Follow new messages only when the reader is already at the bottom —
  // yanking the view while someone reads back is infuriating.
  useEffect(() => {
    if (atBottom) scrollToBottom();
  }, [messages.length, atBottom, scrollToBottom]);

  const onScroll = (e) => {
    const el = e.currentTarget;
    setAtBottom(el.scrollHeight - el.scrollTop - el.clientHeight < 90);
  };

  const handleDraft = (value) => {
    setDraft(value);
    channelRef.current?.setTyping(value.length > 0);
  };

  const submit = async (e) => {
    e?.preventDefault();
    const body = draft.trim();
    if (!body || sending || !conversationId) return;

    // Optimistic bubble so the message appears instantly.
    const tempId = `temp-${Date.now()}`;
    const optimistic = {
      id: tempId,
      conversation_id: conversationId,
      sender_id: profile.id,
      body,
      kind: "text",
      created_at: new Date().toISOString(),
      pending: true,
    };
    setMessages((list) => [...list, optimistic]);
    setDraft("");
    setAtBottom(true);
    channelRef.current?.setTyping(false);
    setSending(true);

    try {
      const saved = await sendMessage({ conversationId, senderId: profile.id, body });
      setMessages((list) => list.map((m) => (m.id === tempId ? saved : m)));
      onMessageSent?.(saved);
    } catch (err) {
      setMessages((list) => list.filter((m) => m.id !== tempId));
      setDraft(body); // hand the text back rather than losing it
      toast.error(friendlyError(err));
    } finally {
      setSending(false);
    }
  };

  const onKeyDown = (e) => {
    // Enter sends; Shift+Enter makes a new line.
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  };

  const grouped = useMemo(() => groupByDay(messages), [messages]);

  if (!conversationId) return null;

  return (
    <div className={cn("flex flex-col min-h-0 h-full bg-surface", className)}>
      {/* Header */}
      {!compact && (
        <header className="flex items-center gap-3 px-4 sm:px-5 h-16 border-b border-line shrink-0">
          <Avatar name={other?.full_name} src={other?.avatar_url} size="sm" online={theyreOnline} />
          <div className="min-w-0">
            <p className="font-bold text-[14px] truncate">{other?.full_name || "Conversation"}</p>
            <p className="text-[11.5px] text-ink-500">
              {theyreTyping ? (
                <span className="text-brand-600 font-semibold">typing…</span>
              ) : theyreOnline ? (
                "Online now"
              ) : (
                other?.role === "tutor" || other?.role === "admin"
                  ? "Your tutor · usually replies within 2 hours"
                  : "Student"
              )}
            </p>
          </div>
        </header>
      )}

      {/* Messages */}
      <div ref={scrollRef} onScroll={onScroll} className="flex-1 overflow-y-auto scroll-thin px-4 sm:px-5 py-5 relative">
        {loading ? (
          <div className="flex justify-center py-10">
            <Spinner />
          </div>
        ) : messages.length === 0 ? (
          <div className="text-center py-12 px-6 max-w-sm mx-auto">
            <Avatar name={other?.full_name} src={other?.avatar_url} size="xl" className="mx-auto mb-4" />
            <p className="font-display font-extrabold text-lg tracking-tight mb-2">
              Say hello to {other?.full_name?.split(" ")[0] || "your tutor"}
            </p>
            <p className="text-[13px] text-ink-500 leading-relaxed">
              Ask a question, share what you're stuck on, or arrange a session. Messages here are private between the
              two of you.
            </p>
          </div>
        ) : (
          grouped.map((group) => (
            <div key={group.day}>
              <div className="flex items-center gap-3 my-5">
                <span className="flex-1 h-px bg-line" />
                <span className="text-[11px] font-bold text-ink-400 uppercase tracking-wide">{group.day}</span>
                <span className="flex-1 h-px bg-line" />
              </div>
              {group.items.map((m, i) => (
                <Bubble
                  key={m.id}
                  message={m}
                  mine={m.sender_id === profile?.id}
                  other={other}
                  showAvatar={group.items[i - 1]?.sender_id !== m.sender_id}
                />
              ))}
            </div>
          ))
        )}

        {theyreTyping && (
          <div className="flex items-center gap-2 mt-2">
            <Avatar name={other?.full_name} src={other?.avatar_url} size="xs" />
            <div className="bg-ink-100 rounded-2xl rounded-bl-sm px-3.5 py-3 flex gap-1">
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className="size-1.5 rounded-full bg-ink-400 animate-bounce"
                  style={{ animationDelay: `${i * 0.15}s` }}
                />
              ))}
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Jump to latest */}
      {!atBottom && messages.length > 0 && (
        <button
          onClick={() => {
            setAtBottom(true);
            scrollToBottom();
          }}
          className="absolute bottom-24 right-6 size-10 rounded-full bg-ink-900 text-white grid place-items-center shadow-[var(--shadow-lg)] hover:bg-ink-800 z-10"
          aria-label="Jump to latest message"
        >
          <ArrowDown size={17} />
        </button>
      )}

      {/* Composer */}
      <form onSubmit={submit} className="border-t border-line p-3 sm:p-4 shrink-0 bg-surface">
        <div className="flex items-end gap-2">
          <textarea
            value={draft}
            onChange={(e) => handleDraft(e.target.value)}
            onKeyDown={onKeyDown}
            rows={1}
            placeholder={`Message ${other?.full_name?.split(" ")[0] || ""}…`}
            aria-label="Write a message"
            className="flex-1 resize-none max-h-32 min-h-11 py-3 px-4 bg-paper border border-line rounded-[var(--radius-lg)] text-sm leading-snug placeholder:text-ink-400 focus:outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/12 scroll-thin"
            style={{ height: "auto" }}
            onInput={(e) => {
              e.target.style.height = "auto";
              e.target.style.height = `${Math.min(e.target.scrollHeight, 128)}px`;
            }}
          />
          <button
            type="submit"
            disabled={!draft.trim() || sending}
            aria-label="Send message"
            className="size-11 shrink-0 rounded-full bg-brand-600 text-white grid place-items-center hover:bg-brand-700 disabled:opacity-40 disabled:pointer-events-none transition-colors"
          >
            {sending ? <Spinner size={16} className="text-white" /> : <Send size={17} />}
          </button>
        </div>
        <p className="text-[10.5px] text-ink-400 mt-2 px-1">
          Enter to send · Shift + Enter for a new line
        </p>
      </form>
    </div>
  );
}

function Bubble({ message, mine, other, showAvatar }) {
  const isSystem = message.kind === "system";

  if (isSystem) {
    return (
      <p className="text-center text-[11.5px] text-ink-400 my-3 px-6 leading-relaxed">{message.body}</p>
    );
  }

  return (
    <div className={cn("flex gap-2 mb-1.5 items-end", mine ? "justify-end" : "justify-start")}>
      {!mine && (
        <span className="w-7 shrink-0">
          {showAvatar && <Avatar name={other?.full_name} src={other?.avatar_url} size="xs" />}
        </span>
      )}
      <div
        className={cn(
          "max-w-[78%] sm:max-w-[70%] px-3.5 py-2.5 text-[13.5px] leading-relaxed break-words",
          mine
            ? "bg-brand-600 text-white rounded-2xl rounded-br-sm"
            : "bg-ink-100 text-ink-900 rounded-2xl rounded-bl-sm",
          message.pending && "opacity-60",
        )}
      >
        <p className="whitespace-pre-wrap">{message.body}</p>
        <p className={cn("text-[10px] mt-1", mine ? "text-white/60" : "text-ink-400")}>
          {message.pending ? "Sending…" : messageTime(message.created_at)}
        </p>
      </div>
    </div>
  );
}

function groupByDay(messages) {
  const groups = [];
  for (const m of messages) {
    const last = groups[groups.length - 1];
    if (last && isSameDayAs(last.items[0].created_at, m.created_at)) {
      last.items.push(m);
    } else {
      groups.push({ day: dayLabel(m.created_at), items: [m] });
    }
  }
  return groups;
}

function dayLabel(value) {
  const date = new Date(value);
  const today = new Date();
  const yesterday = new Date(Date.now() - 86_400_000);
  if (date.toDateString() === today.toDateString()) return "Today";
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
  return date.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
}
