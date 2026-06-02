"use client";

import CommandShell from "@/components/shell/CommandShell";
import GlassPanel from "@/components/ui/GlassPanel";
import SectionHeading from "@/components/ui/SectionHeading";
import StatusBadge from "@/components/ui/StatusBadge";
import { useLiveIncidents } from "@/hooks/useLiveIncidents";
import { getIncidentSeverityTone } from "@/lib/incident-status";
import { getDisasterIcon } from "@/lib/ai/emergencyRecommendation";

export default function TrackIncidentsPage() {
  const { incidents, loading, error } = useLiveIncidents({ mine: true });

  return (
    <CommandShell>
      <main className="resq-shell pb-20 pt-8 lg:pt-10">
        <SectionHeading
          eyebrow="Report tracking"
          title="Your incident timeline"
          description="Follow AI review, admin acceptance, rescue dispatch, and resolution updates for reports you submitted."
        />

        {error ? (
          <p className="mt-6 rounded-3xl border border-rose-400/30 bg-rose-500/10 px-5 py-4 text-sm text-rose-100">
            {error}
          </p>
        ) : null}

        <div className="mt-8 grid gap-6">
          {loading ? (
            <GlassPanel className="p-6 text-sm text-slate-300">Loading your incident reports…</GlassPanel>
          ) : null}

          {!loading && incidents.length === 0 ? (
            <GlassPanel className="p-6 text-sm text-slate-300">
              You haven&apos;t submitted any incidents yet.
            </GlassPanel>
          ) : null}

          {incidents.map((incident) => (
            <GlassPanel key={incident.id} className="p-6">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="flex items-start gap-4">
                  <span className="text-4xl">{getDisasterIcon(incident.disasterType || "unknown")}</span>
                  <div>
                    <h2 className="text-xl font-semibold text-white">{incident.title}</h2>
                    <p className="mt-1 text-sm text-slate-400">
                      {new Date(incident.createdAt).toLocaleString()}
                    </p>
                    <p className="mt-2 text-sm text-slate-300">
                      {incident.address || `${incident.latitude.toFixed(4)}, ${incident.longitude.toFixed(4)}`}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <StatusBadge
                    label={incident.severityLabel || incident.severity}
                    tone={getIncidentSeverityTone(incident.severity)}
                  />
                  <span className="inline-flex rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-slate-200">
                    {incident.statusLabel || incident.status}
                  </span>
                </div>
              </div>

              <p className="mt-4 text-sm text-slate-300">
                {incident.aiAnalysis?.recommendedAction ||
                  incident.description ||
                  "We are processing your report and will update this timeline as soon as new information arrives."}
              </p>

              <div className="mt-5 grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
                <div className="rounded-3xl border border-white/10 bg-slate-950/55 p-4">
                  <p className="text-xs uppercase tracking-[0.22em] text-slate-400">Timeline</p>
                  <div className="mt-4 space-y-3">
                    {incident.timeline?.map((step) => (
                      <div key={step.key} className="flex items-start gap-3">
                        <div
                          className={`mt-1 h-3 w-3 rounded-full ${
                            step.status === "completed"
                              ? "bg-emerald-300"
                              : step.status === "skipped"
                                ? "bg-red-300"
                                : "bg-white/20"
                          }`}
                        />
                        <div>
                          <p className="text-sm font-medium text-white">{step.label}</p>
                          <p className="text-xs text-slate-400">
                            {step.timestamp
                              ? new Date(step.timestamp).toLocaleString()
                              : step.status === "pending"
                                ? "Awaiting update"
                                : "Skipped"}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-3xl border border-white/10 bg-slate-950/55 p-4">
                  <p className="text-xs uppercase tracking-[0.22em] text-slate-400">Rescue status</p>
                  <div className="mt-4 space-y-2 text-sm text-slate-300">
                    <p>Mission: {incident.latestMission?.status.replace(/_/g, " ") || "Not assigned yet"}</p>
                    <p>Team: {incident.latestMission?.team?.name || "Pending dispatch"}</p>
                    <p>Responder: {incident.latestMission?.assignee?.name || "Pending"}</p>
                    <p>
                      AI confidence:{" "}
                      {incident.confidence != null ? `${incident.confidence.toFixed(1)}%` : "Pending"}
                    </p>
                  </div>
                </div>
              </div>
            </GlassPanel>
          ))}
        </div>
      </main>
    </CommandShell>
  );
}
