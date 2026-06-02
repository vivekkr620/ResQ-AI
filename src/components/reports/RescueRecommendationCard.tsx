"use client";

import { Stethoscope, Truck } from "lucide-react";

import type { IntelligencePayload } from "@/lib/ai/types";

export default function RescueRecommendationCard({
  intelligence,
}: {
  intelligence: IntelligencePayload | null;
}) {
  const action = intelligence?.recommendedAction ?? null;
  const pri = intelligence?.priorityScore ?? null;
  const rec =
    intelligence?.breakdown &&
    typeof intelligence.breakdown === "object" &&
    "recommendation" in intelligence.breakdown
      ? (intelligence.breakdown as { recommendation?: Record<string, unknown> })
          .recommendation
      : null;

  const units = Array.isArray(rec?.requiredUnits)
    ? (rec?.requiredUnits as string[])
    : [];
  const vehicles = Array.isArray(rec?.rescueVehicles)
    ? (rec?.rescueVehicles as string[])
    : [];

  return (
    <div className="rounded-3xl border border-white/10 bg-slate-950/55 p-5">
      <p className="text-xs uppercase tracking-[0.24em] text-slate-400">
        Rescue recommendation engine
      </p>
      <div className="mt-4 flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-white">
            {action ? "Recommended action" : "Awaiting intelligence"}
          </p>
          <p className="mt-2 whitespace-pre-line text-sm leading-6 text-slate-300">
            {action ??
              "Once analysis completes, the system generates a priority-scored rescue recommendation."}
          </p>
        </div>
        <div className="flex gap-2">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-cyan-400/12 text-cyan-200">
            <Truck className="h-5 w-5" />
          </span>
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-cyan-400/12 text-cyan-200">
            <Stethoscope className="h-5 w-5" />
          </span>
        </div>
      </div>

      {units.length > 0 ? (
        <div className="mt-4">
          <p className="text-xs text-slate-400">Required units</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {units.map((u) => (
              <span
                key={u}
                className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-slate-200"
              >
                {u}
              </span>
            ))}
          </div>
        </div>
      ) : null}

      {vehicles.length > 0 ? (
        <div className="mt-3">
          <p className="text-xs text-slate-400">Rescue vehicles</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {vehicles.map((v) => (
              <span
                key={v}
                className="rounded-full border border-cyan-500/20 bg-cyan-500/10 px-3 py-1.5 text-xs text-cyan-100"
              >
                {v}
              </span>
            ))}
          </div>
        </div>
      ) : null}

      <div className="mt-4 flex flex-wrap gap-2">
        <span className="rounded-full border border-white/10 bg-white/5 px-3 py-2 text-xs text-slate-200">
          Priority: {pri ?? "pending"}
        </span>
        {typeof rec?.medicalUrgency === "string" ? (
          <span className="rounded-full border border-white/10 bg-white/5 px-3 py-2 text-xs text-slate-200">
            Medical: {rec.medicalUrgency}
          </span>
        ) : null}
        {typeof rec?.evacuationPriority === "string" ? (
          <span className="rounded-full border border-white/10 bg-white/5 px-3 py-2 text-xs text-slate-200">
            Evacuation: {rec.evacuationPriority}
          </span>
        ) : null}
      </div>
    </div>
  );
}
