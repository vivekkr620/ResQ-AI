"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { LocateFixed, Satellite, ShieldAlert } from "lucide-react";

export type GeoPoint = {
  latitude: number;
  longitude: number;
  accuracy?: number | null;
};

type Props = {
  value: GeoPoint | null;
  onChange: (value: GeoPoint | null) => void;
};

export default function LocationTracker({ value, onChange }: Props) {
  const [status, setStatus] = useState<
    "idle" | "requesting" | "tracking" | "blocked" | "error"
  >("idle");
  const [error, setError] = useState<string | null>(null);
  const watchIdRef = useRef<number | null>(null);

  const label = useMemo(() => {
    if (!value) return "No GPS lock";
    return `${value.latitude.toFixed(5)}, ${value.longitude.toFixed(5)}`;
  }, [value]);

  function stop() {
    if (watchIdRef.current != null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
    }
    watchIdRef.current = null;
    setStatus("idle");
  }

  function start() {
    if (!navigator.geolocation) {
      setStatus("error");
      setError("Geolocation not supported on this device.");
      return;
    }

    setStatus("requesting");
    setError(null);

    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        setStatus("tracking");
        onChange({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          accuracy: pos.coords.accuracy ?? null,
        });
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          setStatus("blocked");
          setError("Location permission blocked.");
        } else {
          setStatus("error");
          setError(err.message || "Location error.");
        }
      },
      {
        enableHighAccuracy: true,
        maximumAge: 5000,
        timeout: 15000,
      },
    );
  }

  useEffect(() => {
    return () => stop();
  }, []);

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Satellite className="h-4 w-4 text-cyan-200" />
          <p className="text-sm font-medium text-white">{label}</p>
        </div>
        {value?.accuracy != null ? (
          <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-slate-300">
            ±{Math.round(value.accuracy)}m
          </span>
        ) : null}
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={start}
          className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/6 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/10"
        >
          <LocateFixed className="h-3.5 w-3.5 text-cyan-200" />
          Start tracking
        </button>
        <button
          type="button"
          onClick={stop}
          className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/6 px-4 py-2 text-xs font-semibold text-slate-200 transition hover:bg-white/10"
        >
          Stop
        </button>
      </div>

      {status === "blocked" || status === "error" ? (
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-100">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4" />
            <span>{error}</span>
          </div>
        </div>
      ) : null}

      {status === "tracking" ? (
        <p className="text-xs text-slate-300">
          Live tracking enabled. Coordinates will attach automatically to uploads.
        </p>
      ) : (
        <p className="text-xs text-slate-400">
          Grant location permission to auto-attach GPS metadata.
        </p>
      )}
    </div>
  );
}

