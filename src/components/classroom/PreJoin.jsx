import { useEffect } from "react";
import { Mic, MicOff, Video, VideoOff, Settings2, ArrowRight } from "lucide-react";
import { Button, Select, Alert, Avatar, Spinner } from "../ui";
import { VideoTile } from "./VideoTile";
import { cn } from "../../lib/cn";
import { sessionWhen } from "../../lib/format";

/**
 * The lobby. Nothing derails a lesson faster than five minutes of "I can't
 * hear you", so the camera, microphone and speaker are all chosen and checked
 * before anyone joins.
 */
export function PreJoin({ booking, other, call, onJoin, joining }) {
  const { local, devices, callState, error, startPreview, toggleCamera, toggleMic, setCamera, setMicrophone } = call;

  useEffect(() => {
    startPreview();
    // startPreview is stable; run once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const cameraOn = Boolean(local?.video);
  const micOn = Boolean(local?.audio);
  const ready = callState === "preview" || callState === "joined";

  return (
    <div className="min-h-screen bg-ink-900 text-white grid place-items-center p-4 sm:p-6">
      <div className="w-full max-w-4xl grid lg:grid-cols-[1.3fr_1fr] gap-6 lg:gap-8 items-center">
        {/* Camera preview */}
        <div>
          <div className="relative aspect-video rounded-[var(--radius-xl)] overflow-hidden bg-ink-800 border border-ink-700">
            {callState === "idle" ? (
              <div className="absolute inset-0 grid place-items-center">
                <Spinner size={26} />
              </div>
            ) : (
              <VideoTile participant={local} isLocal name="You" className="absolute inset-0" showLabel={false} />
            )}

            <div className="absolute bottom-4 inset-x-0 flex justify-center gap-2.5">
              <button
                onClick={toggleMic}
                aria-label={micOn ? "Turn microphone off" : "Turn microphone on"}
                className={cn(
                  "size-12 rounded-full grid place-items-center transition-colors",
                  micOn ? "bg-ink-800/90 text-white hover:bg-ink-700" : "bg-red-500 text-white hover:brightness-110",
                )}
              >
                {micOn ? <Mic size={19} /> : <MicOff size={19} />}
              </button>
              <button
                onClick={toggleCamera}
                aria-label={cameraOn ? "Turn camera off" : "Turn camera on"}
                className={cn(
                  "size-12 rounded-full grid place-items-center transition-colors",
                  cameraOn ? "bg-ink-800/90 text-white hover:bg-ink-700" : "bg-red-500 text-white hover:brightness-110",
                )}
              >
                {cameraOn ? <Video size={19} /> : <VideoOff size={19} />}
              </button>
            </div>
          </div>

          {error && (
            <Alert tone="error" className="mt-4 bg-red-500/10 border-red-500/25 text-red-200">
              {error}
            </Alert>
          )}
        </div>

        {/* Session details + device pickers */}
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-brand-400 mb-3">
            Ready to join
          </p>
          <h1 className="text-white text-[clamp(1.5rem,3vw,2rem)] mb-2">{booking?.subject}</h1>
          <p className="text-[13.5px] text-ink-400 mb-1">{sessionWhen(booking?.starts_at)}</p>

          {other && (
            <div className="flex items-center gap-2.5 mt-4 mb-6">
              <Avatar name={other.full_name} src={other.avatar_url} size="sm" ring />
              <span className="text-[13.5px] text-ink-300">with {other.full_name}</span>
            </div>
          )}

          <div className="space-y-3 mb-6">
            <DevicePicker
              icon={Video}
              label="Camera"
              devices={devices.cameras}
              value={local?.tracks?.video?.track?.getSettings?.()?.deviceId}
              onChange={setCamera}
            />
            <DevicePicker
              icon={Mic}
              label="Microphone"
              devices={devices.microphones}
              value={local?.tracks?.audio?.track?.getSettings?.()?.deviceId}
              onChange={setMicrophone}
            />
          </div>

          <Button size="lg" fullWidth onClick={onJoin} loading={joining} disabled={!ready}>
            Join the classroom <ArrowRight size={17} />
          </Button>

          <p className="text-[11.5px] text-ink-500 mt-4 leading-relaxed flex items-start gap-2">
            <Settings2 size={13} className="shrink-0 mt-0.5" />
            You can change any of this once you're in. If your camera doesn't appear, check the padlock in your
            browser's address bar and allow access.
          </p>
        </div>
      </div>
    </div>
  );
}

function DevicePicker({ icon: Icon, label, devices, value, onChange }) {
  return (
    <label className="block">
      <span className="flex items-center gap-1.5 text-[11px] font-bold text-ink-400 mb-1.5">
        <Icon size={12} /> {label}
      </span>
      <Select
        value={value || ""}
        onChange={(e) => onChange(e.target.value)}
        disabled={!devices.length}
        className="bg-ink-800 border-ink-700 text-white h-10 text-[13px]"
      >
        {!devices.length && <option>No {label.toLowerCase()} found</option>}
        {devices.map((d) => (
          <option key={d.deviceId} value={d.deviceId}>
            {d.label || `${label} ${d.deviceId.slice(0, 6)}`}
          </option>
        ))}
      </Select>
    </label>
  );
}
