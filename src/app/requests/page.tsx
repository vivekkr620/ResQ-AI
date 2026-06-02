"use client";

import { useMemo } from "react";

import AIPredictionPanel from "@/components/ai/AIPredictionPanel";
import AlertsPanel from "@/components/dashboard/AlertsPanel";
import ResponseStatus from "@/components/dashboard/ResponseStatus";
import VolunteerAssignments from "@/components/dashboard/VolunteerAssignments";
import CommandShell from "@/components/shell/CommandShell";
import GlassPanel from "@/components/ui/GlassPanel";
import SectionHeading from "@/components/ui/SectionHeading";
import { useLiveIncidents } from "@/hooks/useLiveIncidents";

export default function RequestsPage() {
  const { incidents, error } = useLiveIncidents();

  const dispatchLanes = useMemo(() => {
    const awaiting = incidents.filter((entry) => entry.status === "reported").length;
    const enRoute = incidents.filter(
      (entry) => entry.status === "verified" || entry.status === "in_progress",
    ).length;
    const stabilization = incidents.filter((entry) => entry.status === "resolved").length;

    return [
      {
        title: "Awaiting assignment",
        summary: `${awaiting} incidents`,
        detail: "Citizen SOS requests pending nearest responder confirmation.",
      },
      {
        title: "En route",
        summary: `${enRoute} operations`,
        detail: "Volunteer units and municipal crews are moving to active zones.",
      },
      {
        title: "Field stabilization",
        summary: `${stabilization} operations`,
        detail: "Containment, extraction, and crowd-management tasks underway.",
      },
    ];
  }, [incidents]);

  return (
    <CommandShell>
      <main className="resq-shell pb-20 pt-8 lg:pt-10">
        <section className="grid gap-7 xl:grid-cols-[1.15fr_0.85fr]">
          <GlassPanel className="p-7 sm:p-9">
            <SectionHeading
              eyebrow="Volunteer dispatch"
              title="Responder assignment console"
              description="Track volunteer availability, dispatch lanes, and mission progress from intake through closure."
            />

            <div className="mt-8 grid gap-5 md:grid-cols-3">
              {dispatchLanes.map((lane) => (
                <div
                  key={lane.title}
                  className="rounded-3xl border border-white/10 bg-slate-950/55 p-6"
                >
                  <p className="text-sm uppercase tracking-[0.22em] text-slate-400">
                    {lane.summary}
                  </p>
                  <p className="mt-3 text-lg font-medium text-white">{lane.title}</p>
                  <p className="mt-3 text-base leading-7 text-slate-300">
                    {lane.detail}
                  </p>
                </div>
              ))}
            </div>
            {error ? <p className="mt-4 text-base text-rose-300">{error}</p> : null}
          </GlassPanel>

          <AIPredictionPanel />
        </section>

        <section className="mt-6 grid gap-6 xl:grid-cols-[0.92fr_1.08fr]">
          <div className="grid gap-6">
            <VolunteerAssignments />
            <ResponseStatus />
          </div>
          <AlertsPanel />
        </section>
      </main>
    </CommandShell>
  );
}
