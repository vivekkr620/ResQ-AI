"use client";

import { useEffect, useState } from "react";

import GlassPanel from "@/components/ui/GlassPanel";
import LivePill from "@/components/ui/LivePill";
import SectionHeading from "@/components/ui/SectionHeading";
import { readAuthSession } from "@/lib/authSession";
import { createRealtimeSocket } from "@/lib/socket-client";
import { activityFeed } from "@/data/commandCenter";

type ActivityItem = {
  id: string;
  title: string;
  detail: string;
  timestamp: string;
};

type IncidentPayload = {
  id: string;
  title: string;
  address?: string | null;
  latitude?: number;
  longitude?: number;
};

type PipelinePayload = {
  incidentId: string;
  status: "queued" | "running" | "completed" | "failed";
  stage?: string | null;
  error?: string | null;
};

type AnalysisPayload = {
  id: string;
  kind?: string;
  incidentId?: string | null;
  outputJson?: {
    disasterType?: string;
    severity?: string;
    recommendedAction?: string;
  } | null;
};

type EmergencyAlertPayload = {
  id: string;
  title: string;
  message: string;
};

function formatTimestamp(date = new Date()) {
  return date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatStage(stage?: string | null) {
  if (!stage) return "pipeline update";
  return stage.replace(/_/g, " ");
}

export default function ActivityFeed() {
  const [items, setItems] = useState<ActivityItem[]>(() => activityFeed);

  useEffect(() => {
    const session = readAuthSession();

    try {
      const socket = createRealtimeSocket(session?.token);

      const prepend = (item: ActivityItem) => {
        setItems((previous) => [item, ...previous].slice(0, 8));
      };

      socket.on("incident:created", (incident: IncidentPayload) => {
        const location =
          incident.address ||
          (incident.latitude != null && incident.longitude != null
            ? `${incident.latitude.toFixed(3)}, ${incident.longitude.toFixed(3)}`
            : "location pending");

        prepend({
          id: `incident-${incident.id}`,
          title: `New incident reported: ${incident.title}`,
          detail: `Field intake accepted and broadcast to command center at ${location}.`,
          timestamp: formatTimestamp(),
        });
      });

      socket.on("ai:pipeline:status", (payload: PipelinePayload) => {
        prepend({
          id: `pipeline-${payload.incidentId}-${payload.stage}-${Date.now()}`,
          title: `AI pipeline ${payload.status}`,
          detail:
            payload.status === "failed"
              ? payload.error || "Pipeline execution failed for this incident."
              : `Incident ${payload.incidentId.slice(0, 8)} moved into ${formatStage(payload.stage)}.`,
          timestamp: formatTimestamp(),
        });
      });

      socket.on("ai:analysis:created", (payload: AnalysisPayload) => {
        if (payload.kind !== "multi_model_intelligence") return;

        prepend({
          id: `analysis-${payload.id}`,
          title: `AI classified ${payload.outputJson?.disasterType ?? "incident"}`,
          detail:
            payload.outputJson?.recommendedAction ||
            `Severity flagged as ${payload.outputJson?.severity ?? "unknown"}.`,
          timestamp: formatTimestamp(),
        });
      });

      socket.on("alert:emergency", (payload: EmergencyAlertPayload) => {
        prepend({
          id: `alert-${payload.id}`,
          title: payload.title,
          detail: payload.message,
          timestamp: formatTimestamp(),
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
    <GlassPanel className="p-6 sm:p-7">
      <SectionHeading
        eyebrow="Live activity"
        title="Command timeline"
        description="Mission control updates from AI monitoring, drones, and volunteer dispatch."
        action={<LivePill label="Command uplink" />}
      />

      <div className="mt-8 space-y-4">
        {items.map((item) => (
          <div
            key={item.id}
            className="flex gap-4 rounded-3xl border border-white/10 bg-slate-950/55 p-4"
          >
            <div className="mt-1 h-3 w-3 shrink-0 rounded-full bg-cyan-300 shadow-[0_0_16px_rgba(103,232,249,0.8)]" />
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-3">
                <p className="font-medium text-white">{item.title}</p>
                <span className="text-xs uppercase tracking-[0.22em] text-cyan-200">
                  {item.timestamp}
                </span>
              </div>
              <p className="text-sm leading-6 text-slate-300">{item.detail}</p>
            </div>
          </div>
        ))}
      </div>
    </GlassPanel>
  );
}
