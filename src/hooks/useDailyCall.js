import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Daily from "@daily-co/daily-js";

/**
 * Wraps a Daily *call object* (not the prebuilt iframe) so the classroom can
 * render its own video tiles and controls. That's what makes the lesson feel
 * like part of Elevate rather than an embedded third-party widget.
 *
 * Lifecycle:
 *   createCallObject()  →  startCamera()  [pre-join preview]
 *                       →  join()         [in the lesson]
 *                       →  leave()/destroy()
 *
 * Daily only permits one call object per page, so this hook owns exactly one
 * and tears it down on unmount.
 */
export function useDailyCall() {
  const callRef = useRef(null);
  const [callState, setCallState] = useState("idle"); // idle | preview | joining | joined | left | error
  const [participants, setParticipants] = useState({});
  const [devices, setDevices] = useState({ cameras: [], microphones: [], speakers: [] });
  const [error, setError] = useState(null);
  const [screenSharer, setScreenSharer] = useState(null);
  const [networkQuality, setNetworkQuality] = useState("good");

  // Create the call object once.
  const getCall = useCallback(() => {
    if (!callRef.current) {
      callRef.current = Daily.createCallObject({
        subscribeToTracksAutomatically: true,
        dailyConfig: { useDevicePreferenceCookies: true },
      });
    }
    return callRef.current;
  }, []);

  const syncParticipants = useCallback(() => {
    const call = callRef.current;
    if (!call) return;
    const all = call.participants();
    setParticipants({ ...all });
    const sharing = Object.values(all).find((p) => p.screen || p.tracks?.screenVideo?.state === "playable");
    setScreenSharer(sharing?.session_id || null);
  }, []);

  useEffect(() => {
    const call = getCall();

    const onParticipantChange = () => syncParticipants();
    const onJoined = () => {
      setCallState("joined");
      syncParticipants();
    };
    const onLeft = () => setCallState("left");
    const onError = (e) => {
      setError(e?.errorMsg || "The call ran into a problem.");
      setCallState("error");
    };
    const onQuality = (e) => setNetworkQuality(e?.threshold || "good");

    call
      .on("joined-meeting", onJoined)
      .on("participant-joined", onParticipantChange)
      .on("participant-updated", onParticipantChange)
      .on("participant-left", onParticipantChange)
      .on("track-started", onParticipantChange)
      .on("track-stopped", onParticipantChange)
      .on("left-meeting", onLeft)
      .on("error", onError)
      .on("network-quality-change", onQuality);

    return () => {
      call
        .off("joined-meeting", onJoined)
        .off("participant-joined", onParticipantChange)
        .off("participant-updated", onParticipantChange)
        .off("participant-left", onParticipantChange)
        .off("track-started", onParticipantChange)
        .off("track-stopped", onParticipantChange)
        .off("left-meeting", onLeft)
        .off("error", onError)
        .off("network-quality-change", onQuality);
      call.destroy().catch(() => {});
      callRef.current = null;
    };
  }, [getCall, syncParticipants]);

  const refreshDevices = useCallback(async () => {
    const call = callRef.current;
    if (!call) return;
    try {
      const { devices: list } = await call.enumerateDevices();
      setDevices({
        cameras: list.filter((d) => d.kind === "videoinput" && d.deviceId),
        microphones: list.filter((d) => d.kind === "audioinput" && d.deviceId),
        speakers: list.filter((d) => d.kind === "audiooutput" && d.deviceId),
      });
    } catch {
      /* permission not granted yet — labels stay empty until it is */
    }
  }, []);

  /** Turn the camera on for the pre-join preview, without joining the room. */
  const startPreview = useCallback(async () => {
    const call = getCall();
    try {
      setCallState("preview");
      await call.startCamera({ startVideoOff: false, startAudioOff: false });
      await refreshDevices();
      syncParticipants();
    } catch (e) {
      setError(
        /Permission|NotAllowed/i.test(e?.message || "")
          ? "We couldn't access your camera or microphone. Allow access in your browser's address bar, then try again."
          : e?.message || "Couldn't start your camera.",
      );
      setCallState("error");
    }
  }, [getCall, refreshDevices, syncParticipants]);

  const join = useCallback(
    async ({ url, token, userName, startVideoOff = false, startAudioOff = false }) => {
      const call = getCall();
      setCallState("joining");
      setError(null);
      try {
        await call.join({ url, token, userName, startVideoOff, startAudioOff });
        await refreshDevices();
      } catch (e) {
        setError(e?.errorMsg || e?.message || "Couldn't join the classroom.");
        setCallState("error");
      }
    },
    [getCall, refreshDevices],
  );

  const leave = useCallback(async () => {
    try {
      await callRef.current?.leave();
    } catch {
      /* already gone */
    }
  }, []);

  const local = participants.local || null;
  const remotes = useMemo(
    () => Object.values(participants).filter((p) => p && !p.local),
    [participants],
  );

  const controls = useMemo(
    () => ({
      toggleCamera: () => callRef.current?.setLocalVideo(!local?.video),
      toggleMic: () => callRef.current?.setLocalAudio(!local?.audio),
      startScreenShare: () => callRef.current?.startScreenShare(),
      stopScreenShare: () => callRef.current?.stopScreenShare(),
      setCamera: (deviceId) => callRef.current?.setInputDevicesAsync({ videoDeviceId: deviceId }),
      setMicrophone: (deviceId) => callRef.current?.setInputDevicesAsync({ audioDeviceId: deviceId }),
      setSpeaker: (deviceId) => callRef.current?.setOutputDeviceAsync({ outputDeviceId: deviceId }),
    }),
    [local?.video, local?.audio],
  );

  return {
    callState,
    error,
    participants,
    local,
    remotes,
    devices,
    screenSharer,
    networkQuality,
    isSharing: Boolean(local?.screen),
    startPreview,
    join,
    leave,
    refreshDevices,
    ...controls,
  };
}

/**
 * Builds a MediaStream from a Daily participant's track so it can be attached
 * to a <video> element. Daily hands back individual tracks, not streams.
 */
export function streamFor(participant, kind = "video") {
  const track = participant?.tracks?.[kind]?.persistentTrack;
  if (!track) return null;
  return new MediaStream([track]);
}
