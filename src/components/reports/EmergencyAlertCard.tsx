"use client";

import { Siren, TriangleAlert } from "lucide-react";

type Props = {
  alert:
    | {
        id: string;
        incidentId?: string | null;
        title: string;
        message: string;
        priorityScore?: number | null;
        createdAt?: string;
      }
    | null;
};

export default function EmergencyAlertCard({ alert }: Props) {
  return (
    <div className="rounded-3xl border border-white/10 bg-slate-950/55 p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.24em] text-slate-400">
            Emergency broadcast
          </p>
          <p className="mt-2 text-lg font-semibold text-white">
            {alert ? "Active emergency alert" : "No emergency alerts"}
          </p>
          <p className="mt-2 text-sm leading-6 text-slate-300">
            {alert
              ? alert.message
              : "High-priority incidents automatically escalate and broadcast to all connected dashboards."}
          </p>
        </div>
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-500/12 text-rose-200">
          {alert ? (
            <Siren className="h-5 w-5 animate-pulse" />
          ) : (
            <TriangleAlert className="h-5 w-5" />
          )}
        </div>
      </div>

      {alert ? (
        <div className="mt-4 rounded-3xl border border-rose-500/25 bg-rose-500/10 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold text-rose-50">{alert.title}</p>
            <span className="rounded-full border border-rose-300/20 bg-rose-500/15 px-3 py-1.5 text-xs text-rose-100">
              Priority {alert.priorityScore ?? "—"}
            </span>
          </div>
          <p className="mt-2 text-xs text-rose-100/80">
            {alert.createdAt ? new Date(alert.createdAt).toLocaleString() : ""}
          </p>
        </div>
      ) : null}
    </div>
  );
}

