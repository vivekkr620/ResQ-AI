"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BellRing, MapPin, Siren } from "lucide-react";

import { readAuthSession } from "@/lib/authSession";
import { createRealtimeSocket } from "@/lib/socket-client";
import type { EmergencyAlertRecord, IncidentApiRecord } from "@/lib/dms-api";

type OverlayAlert = {
  id: string;
  title: string;
  message: string;
  severity?: string | null;
  href?: string;
  location?: string;
};

function playAlertTone() {
  if (typeof window === "undefined" || typeof window.AudioContext === "undefined") {
    return;
  }

  try {
    const context = new window.AudioContext();
    const oscillator = context.createOscillator();
    const gain = context.createGain();

    oscillator.type = "sine";
    oscillator.frequency.value = 880;
    gain.gain.value = 0.03;

    oscillator.connect(gain);
    gain.connect(context.destination);

    oscillator.start();
    oscillator.stop(context.currentTime + 0.18);
    oscillator.onended = () => {
      void context.close();
    };
  } catch {
    // Best-effort alert sound only.
  }
}

export default function RealtimeAlertOverlay() {
  const [alerts, setAlerts] = useState<OverlayAlert[]>([]);

  useEffect(() => {
    const session = readAuthSession();

    try {
      const socket = createRealtimeSocket(session?.token);

      const pushAlert = (alert: OverlayAlert) => {
        playAlertTone();
        setAlerts((previous) => [alert, ...previous].slice(0, 3));
      };

      socket.on("alert:emergency", (payload: EmergencyAlertRecord) => {
        pushAlert({
          id: `emergency-${payload.id}`,
          title: payload.title,
          message: payload.message,
          severity: payload.severity,
          href: payload.incidentId ? `/admin#${payload.incidentId}` : "/admin",
          location:
            payload.latitude != null && payload.longitude != null
              ? `${payload.latitude.toFixed(4)}, ${payload.longitude.toFixed(4)}`
              : undefined,
        });
      });

      socket.on("incident:created", (payload: IncidentApiRecord) => {
        pushAlert({
          id: `incident-${payload.id}`,
          title: `New incident · ${payload.title}`,
          message:
            payload.aiAnalysis?.recommendedAction ||
            payload.description ||
            "A field report has been submitted to the command center.",
          severity: payload.severity,
          href: `/admin#${payload.id}`,
          location: payload.address || `${payload.latitude.toFixed(4)}, ${payload.longitude.toFixed(4)}`,
        });
      });

      return () => {
        socket.disconnect();
      };
    } catch {
      return undefined;
    }
  }, []);

  return (
    <div className="pointer-events-none fixed right-4 top-4 z-[90] flex w-full max-w-sm flex-col gap-3">
      {alerts.map((alert) => (
        <div
          key={alert.id}
          className="pointer-events-auto rounded-3xl border border-red-300/20 bg-slate-950/90 p-4 shadow-[0_24px_80px_rgba(15,23,42,0.55)] backdrop-blur-xl"
        >
          <div className="flex items-start gap-3">
            <div className="mt-1 rounded-2xl bg-red-500/15 p-2 text-red-200">
              {alert.severity === "critical" ? (
                <Siren className="h-4 w-4" />
              ) : (
                <BellRing className="h-4 w-4" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-white">{alert.title}</p>
              <p className="mt-1 text-sm text-slate-300">{alert.message}</p>
              {alert.location ? (
                <p className="mt-2 inline-flex items-center gap-1 text-xs text-slate-400">
                  <MapPin className="h-3 w-3" />
                  {alert.location}
                </p>
              ) : null}
              <div className="mt-3 flex items-center gap-3">
                {alert.href ? (
                  <Link
                    href={alert.href}
                    className="text-xs font-semibold uppercase tracking-[0.18em] text-cyan-200 hover:text-cyan-100"
                  >
                    View details
                  </Link>
                ) : null}
                <button
                  onClick={() => setAlerts((previous) => previous.filter((entry) => entry.id !== alert.id))}
                  className="text-xs uppercase tracking-[0.18em] text-slate-400 hover:text-slate-200"
                >
                  Dismiss
                </button>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
