import { useEffect, useRef } from "react";
import { MicOff, VideoOff, Wifi } from "lucide-react";
import { Avatar } from "../ui";
import { streamFor } from "../../hooks/useDailyCall";
import { cn } from "../../lib/cn";

/**
 * One participant's video. Daily gives us raw MediaStreamTracks, so the stream
 * is assembled here and attached imperatively — React can't express srcObject.
 */
export function VideoTile({ participant, isLocal, name, avatarUrl, className, kind = "video", showLabel = true }) {
  const videoRef = useRef(null);
  const audioRef = useRef(null);

  const videoTrack = participant?.tracks?.[kind]?.persistentTrack;
  const audioTrack = participant?.tracks?.audio?.persistentTrack;
  const cameraOn = kind === "screenVideo" ? Boolean(videoTrack) : Boolean(participant?.video);
  const micOn = Boolean(participant?.audio);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    const stream = streamFor(participant, kind);
    el.srcObject = stream;
    if (stream) el.play?.().catch(() => {});
    return () => {
      if (el) el.srcObject = null;
    };
  }, [participant, kind, videoTrack]);

  // Remote audio needs its own element; the local one must stay muted or the
  // room echoes.
  useEffect(() => {
    const el = audioRef.current;
    if (!el || isLocal) return;
    el.srcObject = audioTrack ? new MediaStream([audioTrack]) : null;
    if (audioTrack) el.play?.().catch(() => {});
    return () => {
      if (el) el.srcObject = null;
    };
  }, [audioTrack, isLocal]);

  const displayName = name || participant?.user_name || "Guest";

  return (
    <div
      className={cn(
        "relative rounded-[var(--radius-lg)] overflow-hidden bg-ink-800 grid place-items-center",
        className,
      )}
    >
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted={isLocal}
        className={cn(
          "absolute inset-0 w-full h-full",
          kind === "screenVideo" ? "object-contain bg-ink-900" : "object-cover",
          isLocal && kind === "video" && "-scale-x-100", // mirror your own camera
          !cameraOn && "hidden",
        )}
      />

      {!isLocal && <audio ref={audioRef} autoPlay playsInline />}

      {!cameraOn && (
        <div className="relative flex flex-col items-center gap-3">
          <Avatar name={displayName} src={avatarUrl} size="xl" />
          <span className="text-ink-300 text-[13px] font-semibold">{displayName}</span>
        </div>
      )}

      {showLabel && (
        <div className="absolute bottom-2.5 left-2.5 flex items-center gap-1.5">
          <span className="bg-ink-900/75 backdrop-blur text-white text-[11px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1.5">
            {!micOn && <MicOff size={11} className="text-red-400" />}
            {isLocal ? "You" : displayName}
          </span>
          {!cameraOn && (
            <span className="bg-ink-900/75 backdrop-blur text-ink-300 p-1.5 rounded-full">
              <VideoOff size={11} />
            </span>
          )}
        </div>
      )}

      {/* An active speaker gets a ring so it's obvious who's talking. */}
      {micOn && participant?.local === false && (
        <span className="absolute inset-0 rounded-[var(--radius-lg)] ring-2 ring-transparent transition-colors pointer-events-none" />
      )}
    </div>
  );
}

export function ConnectionPill({ quality }) {
  const tone =
    quality === "very-low" || quality === "low"
      ? "text-red-400"
      : quality === "warning"
        ? "text-amber-400"
        : "text-emerald-400";
  const label =
    quality === "very-low" ? "Poor connection" : quality === "low" ? "Weak connection" : quality === "warning" ? "Unstable" : "Good connection";

  return (
    <span className={cn("inline-flex items-center gap-1.5 text-[11px] font-semibold", tone)}>
      <Wifi size={12} /> {label}
    </span>
  );
}
