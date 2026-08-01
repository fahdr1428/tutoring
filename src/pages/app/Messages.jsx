import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { MessageSquare, Search, ChevronLeft, Plus } from "lucide-react";
import { Avatar, Button, Input, EmptyState, Spinner, Modal, useToast } from "../../components/ui";
import { ChatThread } from "../../components/chat/ChatThread";
import { useAsync } from "../../hooks/useAsync";
import { useAuth } from "../../lib/auth";
import { useAppData } from "../../hooks/useAppData";
import { listConversations, openConversation } from "../../lib/api/messages";
import { listTutors } from "../../lib/api/profiles";
import { counterpartOf } from "../../lib/chat";
import { relative } from "../../lib/format";
import { friendlyError } from "../../lib/supabase";
import { usePageMeta } from "../../hooks/usePageMeta";
import { cn } from "../../lib/cn";

/**
 * Inbox + thread. On desktop both panes are visible; on mobile the thread
 * takes over the screen once a conversation is opened.
 */
export default function Messages() {
  usePageMeta({ title: "Messages — Elevate", noIndex: true });

  const { conversationId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { profile, isTutor } = useAuth();
  const { unreadByConversation, refreshUnread } = useAppData();

  const { data: conversations, loading, reload } = useAsync(listConversations, []);
  const [query, setQuery] = useState("");
  const [newChatOpen, setNewChatOpen] = useState(false);

  const list = useMemo(() => {
    const rows = conversations || [];
    if (!query.trim()) return rows;
    const q = query.toLowerCase();
    return rows.filter((c) => {
      const other = counterpartOf(c, profile?.id);
      return (
        other?.full_name?.toLowerCase().includes(q) ||
        c.last_message_preview?.toLowerCase().includes(q)
      );
    });
  }, [conversations, query, profile?.id]);

  const active = (conversations || []).find((c) => c.id === conversationId) || null;
  const other = counterpartOf(active, profile?.id);

  // Opening a thread clears its badge.
  useEffect(() => {
    if (conversationId) refreshUnread();
  }, [conversationId, refreshUnread]);

  const startConversation = async (tutorId) => {
    try {
      const id = await openConversation({ studentId: profile.id, tutorId });
      await reload();
      setNewChatOpen(false);
      navigate(`/app/messages/${id}`);
    } catch (e) {
      toast.error(friendlyError(e));
    }
  };

  return (
    <div className="h-[calc(100vh-4rem)] grid lg:grid-cols-[320px_1fr] bg-surface">
      {/* ---------------- Inbox ---------------- */}
      <aside
        className={cn(
          "flex flex-col border-r border-line min-h-0",
          conversationId && "hidden lg:flex",
        )}
      >
        <header className="p-4 border-b border-line shrink-0">
          <div className="flex items-center justify-between mb-3">
            <h1 className="font-display text-lg font-extrabold tracking-tight">Messages</h1>
            {!isTutor && (
              <Button size="xs" variant="soft" onClick={() => setNewChatOpen(true)}>
                <Plus size={13} /> New
              </Button>
            )}
          </div>
          <div className="relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search conversations"
              className="pl-9 h-10 text-[13px]"
              aria-label="Search conversations"
            />
          </div>
        </header>

        <div className="flex-1 overflow-y-auto scroll-thin">
          {loading ? (
            <div className="flex justify-center py-10">
              <Spinner />
            </div>
          ) : list.length === 0 ? (
            <div className="p-6 text-center">
              <p className="text-[13px] text-ink-500 leading-relaxed">
                {query ? "No conversations match that search." : "No conversations yet."}
              </p>
              {!query && !isTutor && (
                <Button size="sm" variant="soft" className="mt-4" onClick={() => setNewChatOpen(true)}>
                  Message a tutor
                </Button>
              )}
            </div>
          ) : (
            list.map((c) => {
              const person = counterpartOf(c, profile?.id);
              const unread = unreadByConversation[c.id] || 0;
              const isActive = c.id === conversationId;
              return (
                <button
                  key={c.id}
                  onClick={() => navigate(`/app/messages/${c.id}`)}
                  className={cn(
                    "w-full text-left flex gap-3 px-4 py-3.5 border-b border-line transition-colors",
                    isActive ? "bg-brand-50" : "hover:bg-ink-50",
                  )}
                >
                  <Avatar name={person?.full_name} src={person?.avatar_url} size="md" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className={cn("text-[13.5px] truncate", unread ? "font-extrabold" : "font-bold")}>
                        {person?.full_name || "Conversation"}
                      </p>
                      {c.last_message_at && (
                        <span className="text-[10.5px] text-ink-400 shrink-0">{relative(c.last_message_at)}</span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 mt-0.5">
                      <p
                        className={cn(
                          "text-[12.5px] truncate flex-1",
                          unread ? "text-ink-900 font-semibold" : "text-ink-500",
                        )}
                      >
                        {c.last_sender_id === profile?.id && "You: "}
                        {c.last_message_preview || "No messages yet"}
                      </p>
                      {unread > 0 && (
                        <span className="bg-brand-600 text-white text-[10px] font-extrabold rounded-full min-w-5 h-5 px-1.5 grid place-items-center shrink-0">
                          {unread > 9 ? "9+" : unread}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* ---------------- Thread ---------------- */}
      <section className={cn("min-h-0 flex flex-col", !conversationId && "hidden lg:flex")}>
        {active ? (
          <>
            <button
              onClick={() => navigate("/app/messages")}
              className="lg:hidden flex items-center gap-1.5 px-4 h-12 border-b border-line text-[13px] font-bold text-ink-600 shrink-0"
            >
              <ChevronLeft size={16} /> All conversations
            </button>
            <ChatThread
              conversation={active}
              other={other}
              onMessageSent={reload}
              className="flex-1 min-h-0"
            />
          </>
        ) : (
          <div className="flex-1 grid place-items-center p-8">
            <EmptyState
              icon={MessageSquare}
              title="Choose a conversation"
              description={
                isTutor
                  ? "Pick a student from the list to read and reply to their messages."
                  : "Pick a conversation, or start a new one with your tutor. Ask anything — that's what they're there for."
              }
              className="border-0 bg-transparent"
              action={
                !isTutor && (
                  <Button variant="soft" onClick={() => setNewChatOpen(true)}>
                    Message a tutor
                  </Button>
                )
              }
            />
          </div>
        )}
      </section>

      <NewConversationModal open={newChatOpen} onClose={() => setNewChatOpen(false)} onPick={startConversation} />
    </div>
  );
}

function NewConversationModal({ open, onClose, onPick }) {
  const { data: tutors, loading } = useAsync(listTutors, [], { immediate: true });

  return (
    <Modal open={open} onClose={onClose} title="Message a tutor" description="Pick who you'd like to talk to." size="md">
      {loading ? (
        <div className="flex justify-center py-8">
          <Spinner />
        </div>
      ) : (
        <div className="space-y-2.5">
          {(tutors || []).map((t) => (
            <button
              key={t.id}
              onClick={() => onPick(t.id)}
              className="w-full flex items-center gap-3.5 p-3.5 rounded-[var(--radius-md)] border border-line hover:border-brand-400 hover:bg-brand-50/40 transition-colors text-left"
            >
              <Avatar name={t.full_name} src={t.avatar_url} size="md" />
              <div className="min-w-0">
                <p className="font-bold text-[14px]">{t.full_name}</p>
                <p className="text-[12.5px] text-ink-500 truncate">{t.tagline}</p>
              </div>
            </button>
          ))}
          {!tutors?.length && (
            <p className="text-[13px] text-ink-500 text-center py-6">No tutors are available to message yet.</p>
          )}
        </div>
      )}
    </Modal>
  );
}
