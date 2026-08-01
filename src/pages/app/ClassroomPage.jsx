import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Mic,
  MicOff,
  Video as VideoIcon,
  VideoOff,
  MonitorUp,
  MonitorX,
  MessageSquare,
  PenLine,
  PhoneOff,
  X,
  Users,
  ArrowLeft,
} from "lucide-react";
import { Button, Spinner, Avatar, useToast } from "../../components/ui";
import { VideoTile, ConnectionPill } from "../../components/classroom/VideoTile";
import { PreJoin } from "../../components/classroom/PreJoin";
import { Whiteboard } from "../../components/classroom/Whiteboard";
import { ChatThread } from "../../components/chat/ChatThread";
import { useDailyCall } from "../../hooks/useDailyCall";
import { useAuth } from "../../lib/auth";
import { getBooking, markJoined, updateBooking } from "../../lib/api/bookings";
import { openConversation, listConversations } from "../../lib/api/messages";
import { supabase, friendlyError } from "../../lib/supabase";
import { readFunctionError } from "../../lib/api/billing";
import { joinWindow, sessionWhen } from "../../lib/format";
import { usePageMeta } from "../../hooks/usePageMeta";
import { cn } from "../../lib/cn";

export default function ClassroomPage() {
  usePageMeta({ title: "Classroom — Elevate", noIndex: true });

  const { bookingId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { profile, isTutor } = useAuth();
  const call = useDailyCall();

  const [booking, setBooking] = useState(null);
  const [room, setRoom] = useState(null); // { url, token }
  const [phase, setPhase] = useState("loading"); // loading | prejoin | joining | in-call | ended | error
  const [fatal, setFatal] = useState(null);
  const [panel, setPanel] = useState(null); // null | 'chat' | 'people'
  const [stage, setStage] = useState("video"); // video | whiteboard
  const [conversation, setConversation] = useState(null);
  const joinedRef = useRef(false);

  const other = useMemo(
    () => (isTutor ? booking?.student : booking?.tutor),
    [booking, isTutor],
  );

  /* ------------------------------ bootstrap ------------------------------ */

  useEffect(() => {
    let active = true;

    (async () => {
      try {
        const record = await getBooking(bookingId);
        if (!active) return;

        if (!record) {
          setFatal("We couldn't find that session. It may have been cancelled.");
          setPhase("error");
          return;
        }
        setBooking(record);

        const { canJoin } = joinWindow(record);
        if (!canJoin) {
          setFatal(
            record.status === "cancelled"
              ? "This session was cancelled."
              : `The classroom opens ten minutes before the start — ${sessionWhen(record.starts_at)}.`,
          );
          setPhase("error");
          return;
        }

        // The Edge Function holds the Daily key, creates a private room and
        // mints a per-user meeting token. The browser never sees the API key.
        const { data, error } = await supabase.functions.invoke("create-daily-room", {
          body: { bookingId },
        });
        if (error) throw new Error(await readFunctionError(error, "Couldn't open the classroom."));
        if (!data?.url) throw new Error(data?.error || "The classroom didn't return a room link.");
        if (!active) return;

        setRoom({ url: data.url, token: data.token });
        setPhase("prejoin");
      } catch (e) {
        if (!active) return;
        setFatal(friendlyError(e));
        setPhase("error");
      }
    })();

    return () => {
      active = false;
    };
  }, [bookingId]);

  // Find (or create) the chat thread so the in-call sidebar has somewhere to post.
  useEffect(() => {
    if (!booking || !profile?.id) return;
    let active = true;
    (async () => {
      try {
        const id = await openConversation({ studentId: booking.student_id, tutorId: booking.tutor_id });
        const all = await listConversations();
        if (active) setConversation(all.find((c) => c.id === id) || { id });
      } catch {
        /* chat is a bonus in here — never block the lesson over it */
      }
    })();
    return () => {
      active = false;
    };
  }, [booking, profile?.id]);

  const doJoin = useCallback(async () => {
    if (!room) return;
    setPhase("joining");
    await call.join({
      url: room.url,
      token: room.token,
      userName: profile?.full_name || "Guest",
    });
  }, [room, call, profile?.full_name]);

  // Once Daily reports we're in, record attendance exactly once.
  useEffect(() => {
    if (call.callState !== "joined" || joinedRef.current) return;
    joinedRef.current = true;
    setPhase("in-call");
    markJoined(bookingId, isTutor ? "tutor" : "student").catch(() => {});
  }, [call.callState, bookingId, isTutor]);

  useEffect(() => {
    if (call.callState === "left" && joinedRef.current) setPhase("ended");
  }, [call.callState]);

  const leave = async () => {
    await call.leave();
    setPhase("ended");
  };

  const finishAndClose = async (markComplete) => {
    if (markComplete && isTutor) {
      try {
        await updateBooking(bookingId, { status: "completed" });
        toast.success("Session marked complete. Don't forget to write up your notes.");
      } catch (e) {
        toast.error(friendlyError(e));
      }
    }
    navigate("/app/sessions");
  };

  /* ------------------------------- render -------------------------------- */

  if (phase === "loading") {
    return (
      <div className="min-h-screen bg-ink-900 grid place-items-center text-white">
        <div className="text-center">
          <Spinner size={30} />
          <p className="text-[14px] text-ink-400 mt-4">Setting up your classroom…</p>
        </div>
      </div>
    );
  }

  if (phase === "error") {
    return (
      <div className="min-h-screen bg-ink-900 grid place-items-center text-white p-6">
        <div className="max-w-md text-center">
          <div className="text-5xl mb-5">🎥</div>
          <h1 className="text-white text-2xl mb-3">Can't open the classroom</h1>
          <p className="text-[14px] text-ink-400 leading-relaxed mb-7">{fatal}</p>
          <div className="flex gap-2.5 justify-center">
            <Button to="/app/sessions">
              <ArrowLeft size={16} /> Back to sessions
            </Button>
            <Button
              variant="outline"
              className="border-ink-700 text-white hover:bg-white/10"
              onClick={() => window.location.reload()}
            >
              Try again
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === "ended") {
    return (
      <div className="min-h-screen bg-ink-900 grid place-items-center text-white p-6">
        <div className="max-w-md text-center">
          <div className="text-5xl mb-5">👋</div>
          <h1 className="text-white text-2xl mb-3">You've left the classroom</h1>
          <p className="text-[14px] text-ink-400 leading-relaxed mb-7">
            {booking?.subject} with {other?.full_name}.
            {isTutor
              ? " Mark it complete when you're done and write up the notes while it's fresh."
              : " Your tutor's notes will appear on the session shortly."}
          </p>
          <div className="flex flex-col sm:flex-row gap-2.5 justify-center">
            {isTutor && <Button onClick={() => finishAndClose(true)}>Mark complete</Button>}
            <Button variant="outline" className="border-ink-700 text-white hover:bg-white/10" onClick={() => finishAndClose(false)}>
              Back to sessions
            </Button>
            <Button
              variant="ghost"
              className="text-ink-400 hover:text-white hover:bg-white/10"
              onClick={() => {
                joinedRef.current = false;
                setPhase("prejoin");
              }}
            >
              Rejoin
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === "prejoin" || phase === "joining") {
    return (
      <PreJoin booking={booking} other={other} call={call} onJoin={doJoin} joining={phase === "joining"} />
    );
  }

  /* ------------------------------ in the call ---------------------------- */

  const { local, remotes, screenSharer, isSharing, networkQuality } = call;
  const sharingParticipant = screenSharer
    ? Object.values(call.participants).find((p) => p.session_id === screenSharer)
    : null;

  return (
    <div className="h-screen flex flex-col bg-ink-900 text-white overflow-hidden">
      {/* Top bar */}
      <header className="h-14 shrink-0 flex items-center gap-3 px-4 border-b border-ink-800">
        <div className="min-w-0">
          <p className="font-display font-extrabold text-[14px] truncate">{booking?.subject}</p>
          <p className="text-[11.5px] text-ink-500 truncate">with {other?.full_name}</p>
        </div>
        <div className="ml-auto flex items-center gap-4">
          <SessionTimer startedAt={booking?.starts_at} />
          <ConnectionPill quality={networkQuality} />
        </div>
      </header>

      <div className="flex-1 flex min-h-0">
        {/* Stage */}
        <main className="flex-1 min-w-0 p-3 sm:p-4">
          {stage === "whiteboard" ? (
            <div className="h-full flex flex-col gap-3">
              <Whiteboard roomId={bookingId} userId={profile?.id} className="flex-1 rounded-[var(--radius-lg)] overflow-hidden border border-ink-700" />
              <div className="flex gap-2.5 h-24 shrink-0">
                {local && <VideoTile participant={local} isLocal name="You" className="aspect-video h-full" />}
                {remotes.map((p) => (
                  <VideoTile key={p.session_id} participant={p} name={p.user_name} avatarUrl={other?.avatar_url} className="aspect-video h-full" />
                ))}
              </div>
            </div>
          ) : sharingParticipant ? (
            <div className="h-full flex flex-col gap-3">
              <VideoTile
                participant={sharingParticipant}
                kind="screenVideo"
                name={`${sharingParticipant.local ? "Your" : `${sharingParticipant.user_name}'s`} screen`}
                className="flex-1 min-h-0"
              />
              <div className="flex gap-2.5 h-24 shrink-0">
                {local && <VideoTile participant={local} isLocal name="You" className="aspect-video h-full" />}
                {remotes.map((p) => (
                  <VideoTile key={p.session_id} participant={p} name={p.user_name} avatarUrl={other?.avatar_url} className="aspect-video h-full" />
                ))}
              </div>
            </div>
          ) : (
            <div
              className={cn(
                "h-full grid gap-3",
                remotes.length === 0 ? "grid-cols-1" : "grid-cols-1 lg:grid-cols-2",
              )}
            >
              {remotes.length === 0 ? (
                <div className="relative h-full">
                  <VideoTile participant={local} isLocal name="You" className="h-full" />
                  <WaitingForOther other={other} />
                </div>
              ) : (
                <>
                  {remotes.map((p) => (
                    <VideoTile
                      key={p.session_id}
                      participant={p}
                      name={p.user_name}
                      avatarUrl={other?.avatar_url}
                      className="h-full min-h-0"
                    />
                  ))}
                  <VideoTile participant={local} isLocal name="You" className="h-full min-h-0" />
                </>
              )}
            </div>
          )}
        </main>

        {/* Side panel */}
        {panel && (
          <aside className="w-full max-w-full sm:w-[360px] shrink-0 border-l border-ink-800 bg-surface text-ink-900 flex flex-col absolute sm:relative inset-0 sm:inset-auto z-20">
            <header className="h-12 flex items-center justify-between px-4 border-b border-line shrink-0">
              <p className="font-display font-extrabold text-[14px] tracking-tight">
                {panel === "chat" ? "Chat" : "In this session"}
              </p>
              <button onClick={() => setPanel(null)} aria-label="Close panel" className="text-ink-400 hover:text-ink-900">
                <X size={17} />
              </button>
            </header>

            {panel === "chat" ? (
              conversation ? (
                <ChatThread conversation={conversation} other={other} compact className="flex-1 min-h-0" />
              ) : (
                <div className="flex-1 grid place-items-center">
                  <Spinner />
                </div>
              )
            ) : (
              <div className="p-4 space-y-3">
                <PersonRow name={`${profile?.full_name} (you)`} avatar={profile?.avatar_url} muted={!local?.audio} />
                {remotes.map((p) => (
                  <PersonRow key={p.session_id} name={p.user_name} avatar={other?.avatar_url} muted={!p.audio} />
                ))}
                {remotes.length === 0 && (
                  <p className="text-[13px] text-ink-500 leading-relaxed">
                    Waiting for {other?.full_name?.split(" ")[0] || "the other person"} to join.
                  </p>
                )}
              </div>
            )}
          </aside>
        )}
      </div>

      {/* Controls */}
      <footer className="h-[76px] shrink-0 border-t border-ink-800 flex items-center justify-center gap-2 px-4">
        <ControlButton onClick={call.toggleMic} active={Boolean(local?.audio)} label={local?.audio ? "Mute" : "Unmute"}>
          {local?.audio ? <Mic size={19} /> : <MicOff size={19} />}
        </ControlButton>
        <ControlButton
          onClick={call.toggleCamera}
          active={Boolean(local?.video)}
          label={local?.video ? "Turn camera off" : "Turn camera on"}
        >
          {local?.video ? <VideoIcon size={19} /> : <VideoOff size={19} />}
        </ControlButton>
        <ControlButton
          onClick={() => (isSharing ? call.stopScreenShare() : call.startScreenShare())}
          active
          highlighted={isSharing}
          label={isSharing ? "Stop sharing" : "Share your screen"}
          className="hidden sm:grid"
        >
          {isSharing ? <MonitorX size={19} /> : <MonitorUp size={19} />}
        </ControlButton>
        <ControlButton
          onClick={() => setStage(stage === "whiteboard" ? "video" : "whiteboard")}
          active
          highlighted={stage === "whiteboard"}
          label="Whiteboard"
        >
          <PenLine size={19} />
        </ControlButton>
        <ControlButton
          onClick={() => setPanel(panel === "chat" ? null : "chat")}
          active
          highlighted={panel === "chat"}
          label="Chat"
        >
          <MessageSquare size={19} />
        </ControlButton>
        <ControlButton
          onClick={() => setPanel(panel === "people" ? null : "people")}
          active
          highlighted={panel === "people"}
          label="Participants"
          className="hidden sm:grid"
        >
          <Users size={19} />
        </ControlButton>

        <button
          onClick={leave}
          className="ml-3 h-12 px-6 rounded-full bg-red-500 text-white font-bold text-[13.5px] flex items-center gap-2 hover:brightness-110 transition-all"
        >
          <PhoneOff size={17} /> Leave
        </button>
      </footer>
    </div>
  );
}

/* -------------------------------------------------------------------------- */

function ControlButton({ children, onClick, active, highlighted, label, className }) {
  return (
    <button
      onClick={onClick}
      title={label}
      aria-label={label}
      className={cn(
        "size-12 rounded-full grid place-items-center transition-colors",
        highlighted
          ? "bg-brand-600 text-white hover:bg-brand-700"
          : active
            ? "bg-ink-800 text-white hover:bg-ink-700"
            : "bg-red-500 text-white hover:brightness-110",
        className,
      )}
    >
      {children}
    </button>
  );
}

function PersonRow({ name, avatar, muted }) {
  return (
    <div className="flex items-center gap-3">
      <Avatar name={name} src={avatar} size="sm" />
      <span className="text-[13.5px] font-semibold flex-1 truncate">{name}</span>
      {muted && <MicOff size={14} className="text-ink-400" />}
    </div>
  );
}

function WaitingForOther({ other }) {
  return (
    <div className="absolute inset-x-0 bottom-6 flex justify-center pointer-events-none">
      <div className="bg-ink-800/90 backdrop-blur px-5 py-3 rounded-full flex items-center gap-3">
        <span className="size-2 rounded-full bg-brand-400 animate-pulse" />
        <p className="text-[13px] text-ink-200">
          Waiting for {other?.full_name?.split(" ")[0] || "the other person"} to join…
        </p>
      </div>
    </div>
  );
}

/** Counts up from the scheduled start so both people can see the time used. */
function SessionTimer({ startedAt }) {
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  if (!startedAt) return null;
  const elapsed = Math.max(0, Math.floor((now - new Date(startedAt).getTime()) / 1000));
  const mm = String(Math.floor(elapsed / 60)).padStart(2, "0");
  const ss = String(elapsed % 60).padStart(2, "0");

  return (
    <span className="text-[12px] font-bold tabular-nums text-ink-300">
      {mm}:{ss}
    </span>
  );
}
