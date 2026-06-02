"use client";

import { useMemo } from "react";

import GlassPanel from "@/components/ui/GlassPanel";
import ProgressBar from "@/components/ui/ProgressBar";
import SectionHeading from "@/components/ui/SectionHeading";
import { useLiveIncidents } from "@/hooks/useLiveIncidents";

export default function ResponseStatus() {
  const { incidents } = useLiveIncidents();

  const responseStages = useMemo(() => {
    const total = Math.max(incidents.length, 1);
    const pending = incidents.filter((incident) => incident.status === "reported").length;
    const accepted = incidents.filter((incident) => incident.status === "verified").length;
    const active = incidents.filter((incident) => incident.status === "in_progress").length;
    const resolved = incidents.filter((incident) => incident.status === "resolved").length;

    return [
      { label: "Pending review", value: pending, target: total, tone: "amber" as const },
      { label: "Accepted", value: accepted, target: total, tone: "cyan" as const },
      { label: "Field operations", value: active, target: total, tone: "red" as const },
      { label: "Resolved", value: resolved, target: total, tone: "emerald" as const },
    ];
  }, [incidents]);

  const averageConfidence = useMemo(() => {
    const values = incidents
      .map((incident) => incident.confidence)
      .filter((value): value is number => typeof value === "number");

    if (!values.length) {
      return "Pending";
    }

    return `${(values.reduce((sum, value) => sum + value, 0) / values.length).toFixed(1)}%`;
  }, [incidents]);

  return (
    <GlassPanel className="p-6 sm:p-7">
      <SectionHeading
        eyebrow="Response tracker"
        title="Mission pipeline"
        description="Operational throughput across dispatch, on-site stabilization, extraction, and final closure."
      />

      <div className="mt-8 space-y-6">
        {responseStages.map((stage) => (
          <div key={stage.label} className="space-y-2">
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="text-slate-200">{stage.label}</span>
              <span className="font-medium text-white">
                {stage.value}/{stage.target}
              </span>
            </div>
            <ProgressBar
              value={stage.value}
              max={stage.target}
              tone={stage.tone}
            />
          </div>
        ))}
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <div className="rounded-3xl border border-white/10 bg-slate-950/55 p-4">
          <p className="text-xs uppercase tracking-[0.22em] text-slate-400">
            AI confidence
          </p>
          <p className="mt-2 font-heading text-3xl text-white">{averageConfidence}</p>
        </div>
        <div className="rounded-3xl border border-white/10 bg-slate-950/55 p-4">
          <p className="text-xs uppercase tracking-[0.22em] text-slate-400">
            Active missions
          </p>
          <p className="mt-2 font-heading text-3xl text-white">
            {incidents.filter((incident) => incident.latestMission).length}
          </p>
        </div>
      </div>
    </GlassPanel>
  );
}
