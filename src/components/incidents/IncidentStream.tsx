"use client";

import { useWebSocket } from "@/hooks/useWebSocket";

export default function IncidentStream() {
  const incidents = useWebSocket();

  return (
    <div className="space-y-3">
      <h2 className="text-lg font-semibold">Live Incident Feed</h2>

      {incidents.map((incident) => (
        <div
          key={incident.id}
          className="animate-pulse rounded-lg border bg-red-50 p-3"
        >
          <p className="font-medium text-slate-900">{incident.title}</p>
          <p className="text-sm text-slate-700">{incident.location}</p>
          <p className="text-xs uppercase tracking-[0.18em] text-red-700">
            {[incident.severity, incident.status].filter(Boolean).join(" • ")}
          </p>
        </div>
      ))}
    </div>
  );
}
