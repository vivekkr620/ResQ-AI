"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Flame,
  LifeBuoy,
  ShieldAlert,
  TrafficCone,
  Waves,
} from "lucide-react";

import GlassPanel from "@/components/ui/GlassPanel";
import SectionHeading from "@/components/ui/SectionHeading";
import StatusBadge from "@/components/ui/StatusBadge";
import { readAuthSession } from "@/lib/authSession";
import { createRealtimeSocket } from "@/lib/socket-client";
import { alertFeed } from "@/data/commandCenter";
import type { AlertFeedItem, IncidentType } from "@/types/command-center";
import { fetchEmergencyAlerts, type EmergencyAlertRecord } from "@/lib/dms-api";

const iconByType: Record<IncidentType, typeof Flame> = {
  fire: Flame,
  flood: Waves,
  accident: TrafficCone,
  sos: LifeBuoy,
  collapse: ShieldAlert,
};

export default function AlertsPanel() {
  const [alerts, setAlerts] = useState<EmergencyAlertRecord[]>([]);

  useEffect(() => {
    let mounted = true;
    fetchEmergencyAlerts()
      .then((items) => {
        if (mounted) setAlerts(items);
      })
      .catch(() => undefined);
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const session = readAuthSession();

    try {
      const socket = createRealtimeSocket(session?.token);

      socket.on("alert:emergency", (payload: EmergencyAlertRecord) => {
        setAlerts((previous) =>
          [payload, ...previous.filter((alert) => alert.id !== payload.id)].slice(0, 12),
        );
      });

      return () => {
        socket.disconnect();
      };
    } catch {
      return undefined;
    }
  }, []);

  const feed = useMemo<AlertFeedItem[]>(() => {
    if (!alerts.length) return alertFeed;
    return alerts.slice(0, 6).map((alert) => ({
      id: alert.id,
      title: alert.title,
      type: "sos" as const,
      severity:
        alert.severity === "critical" || alert.severity === "high"
          ? alert.severity
          : "moderate",
      timestamp: new Date(alert.createdAt).toLocaleTimeString(),
      location:
        alert.latitude != null && alert.longitude != null
          ? `${alert.latitude.toFixed(4)}, ${alert.longitude.toFixed(4)}`
          : "Location unavailable",
      district: "Emergency Channel",
      summary: alert.message,
    }));
  }, [alerts]);

  return (
    <GlassPanel className="h-full p-5 sm:p-6">
      <SectionHeading
        eyebrow="Live alerts"
        title="Incoming command feed"
        description="Auto-refreshing incident summaries prioritized by mission severity."
      />

      <div className="mt-6 space-y-3">
        {feed.map((alert) => {
          const AlertIcon = iconByType[alert.type];

          return (
            <div
              key={alert.id}
              className="rounded-3xl border border-white/10 bg-slate-950/55 p-4 transition hover:border-cyan-300/20 hover:bg-white/6"
            >
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-slate-800 to-slate-900 ring-1 ring-white/10">
                  <AlertIcon className="h-5 w-5 text-cyan-200" />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-medium text-white">{alert.title}</p>
                    <StatusBadge label={alert.severity} tone={alert.severity} />
                  </div>
                  <p className="mt-2 text-sm text-slate-300">{alert.summary}</p>
                  <div className="mt-3 flex flex-wrap items-center gap-3 text-xs uppercase tracking-[0.18em] text-slate-400">
                    <span>{alert.location}</span>
                    <span>{alert.district}</span>
                    <span className="text-cyan-200">{alert.timestamp}</span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </GlassPanel>
  );
}
