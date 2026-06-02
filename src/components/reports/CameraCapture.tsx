"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Camera, CameraOff } from "lucide-react";

type Props = {
  onCapture: (file: File) => void;
};

export default function CameraCapture({ onCapture }: Props) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [active, setActive] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canUse = useMemo(
    () => typeof navigator !== "undefined" && !!navigator.mediaDevices,
    [],
  );

  async function start() {
    if (!canUse) {
      setError("Camera not supported.");
      return;
    }
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setActive(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Camera permission denied.");
    }
  }

  function stop() {
    streamRef.current?.getTracks()?.forEach((t) => t.stop());
    streamRef.current = null;
    setActive(false);
  }

  async function capture() {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const blob: Blob | null = await new Promise((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.92),
    );
    if (!blob) return;

    const file = new File([blob], `capture-${Date.now()}.jpg`, {
      type: "image/jpeg",
    });
    onCapture(file);
  }

  useEffect(() => {
    return () => stop();
  }, []);

  return (
    <div className="rounded-3xl border border-white/10 bg-slate-950/55 p-5">
      <p className="text-xs uppercase tracking-[0.24em] text-slate-400">
        Live camera capture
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
          onClick={active ? stop : start}
          className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/6 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/10"
        >
          {active ? (
            <CameraOff className="h-3.5 w-3.5 text-cyan-200" />
          ) : (
            <Camera className="h-3.5 w-3.5 text-cyan-200" />
          )}
          {active ? "Stop camera" : "Start camera"}
        </button>

        <button
          type="button"
          onClick={capture}
          disabled={!active}
          className="inline-flex items-center gap-2 rounded-full bg-cyan-300 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-cyan-200 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Camera className="h-3.5 w-3.5" />
          Capture
        </button>
      </div>
    </div>
  );
}

