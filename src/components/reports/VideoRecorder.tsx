"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Square, Video } from "lucide-react";

type Props = {
  onRecord: (file: File) => void;
};

export default function VideoRecorder({ onRecord }: Props) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const [active, setActive] = useState(false);
  const [recording, setRecording] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canUse = useMemo(
    () =>
      typeof navigator !== "undefined" &&
      !!navigator.mediaDevices &&
      typeof MediaRecorder !== "undefined",
    [],
  );

  async function startCamera() {
    if (!canUse) {
      setError("Video recording not supported.");
      return;
    }

    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
        audio: true,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setActive(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Permission denied.");
    }
  }

  function stopCamera() {
    streamRef.current?.getTracks()?.forEach((t) => t.stop());
    streamRef.current = null;
    setActive(false);
  }

  function startRecording() {
    const stream = streamRef.current;
    if (!stream) return;
    chunksRef.current = [];
    const recorder = new MediaRecorder(stream, {
      mimeType: "video/webm;codecs=vp8,opus",
    });
    recorderRef.current = recorder;

    recorder.ondataavailable = (evt) => {
      if (evt.data && evt.data.size > 0) chunksRef.current.push(evt.data);
    };
    recorder.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: "video/webm" });
      const file = new File([blob], `recording-${Date.now()}.webm`, {
        type: "video/webm",
      });
      onRecord(file);
    };

    recorder.start();
    setRecording(true);
  }

  function stopRecording() {
    recorderRef.current?.stop();
    recorderRef.current = null;
    setRecording(false);
  }

  useEffect(() => {
    return () => {
      try {
        recorderRef.current?.stop();
      } catch {
        // ignore
      }
      stopCamera();
    };
  }, []);

  return (
    <div className="rounded-3xl border border-white/10 bg-slate-950/55 p-5">
      <p className="text-xs uppercase tracking-[0.24em] text-slate-400">
        Video recorder
      </p>

      <div className="mt-4 overflow-hidden rounded-3xl border border-white/10 bg-black/30">
        <video ref={videoRef} className="h-40 w-full object-cover" muted playsInline />
      </div>

      {error ? (
        <p className="mt-3 text-xs text-rose-200/90">{error}</p>
      ) : null}

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={active ? stopCamera : startCamera}
          className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/6 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/10"
        >
          <Video className="h-3.5 w-3.5 text-cyan-200" />
          {active ? "Stop camera" : "Start camera"}
        </button>

        <button
          type="button"
          onClick={recording ? stopRecording : startRecording}
          disabled={!active}
          className="inline-flex items-center gap-2 rounded-full bg-cyan-300 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-cyan-200 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {recording ? (
            <Square className="h-3.5 w-3.5" />
          ) : (
            <Video className="h-3.5 w-3.5" />
          )}
          {recording ? "Stop recording" : "Record"}
        </button>
      </div>
    </div>
  );
}

