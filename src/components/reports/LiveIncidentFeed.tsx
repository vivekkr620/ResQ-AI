"use client";

import { useWebSocket } from "@/hooks/useWebSocket";
import GlassPanel from "@/components/ui/GlassPanel";

export default function LiveIncidentFeed() {
  const incidents = useWebSocket();

  return (
    <GlassPanel className="p-6">
      <p className="text-xs uppercase tracking-[0.24em] text-slate-400">
        Live incident feed
      </p>
      <div className="mt-4 space-y-3">
        {incidents.length === 0 ? (
          <p className="text-sm text-slate-300">
            Waiting for new incident broadcasts…
          </p>
        ) : (
          incidents.map((incident) => (
            <div
              key={incident.id}
              className="rounded-3xl border border-white/10 bg-slate-950/55 p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-white">
                    {incident.title}
                  </p>
                  <p className="mt-1 text-xs text-slate-300">
                    {incident.location}
                  </p>
                </div>
                <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-slate-200">
                  {incident.severity ?? "—"}
                </span>
              </div>
              <div className="mt-2 text-xs text-slate-400">
                Status: {incident.status ?? "reported"}
              </div>
            </div>
          ))
        )}
      </div>
    </GlassPanel>
  );
}

