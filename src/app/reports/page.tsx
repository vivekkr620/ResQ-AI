"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { Calendar, MapPin, Users } from "lucide-react";

import CommandShell from "@/components/shell/CommandShell";
import GlassPanel from "@/components/ui/GlassPanel";
import SectionHeading from "@/components/ui/SectionHeading";
import { useLiveIncidents } from "@/hooks/useLiveIncidents";
import type { IncidentApiRecord } from "@/lib/dms-api";

export default function ReportsPage() {
  const [selectedIncident, setSelectedIncident] = useState<IncidentApiRecord | null>(null);
  const { incidents, loading, error } = useLiveIncidents();

  const resolvedIncidents = useMemo(
    () => incidents.filter((incident) => incident.status === "resolved"),
    [incidents],
  );

  return (
    <CommandShell>
      <main className="resq-shell pb-20 pt-8 lg:pt-10">
        <SectionHeading
          eyebrow="Incident History"
          title="Solved Disasters & Accidents"
          description="Review past incidents successfully resolved by ResQ-AI's emergency response system."
        />

        {selectedIncident ? (
          <GlassPanel className="mt-8 p-7 sm:p-8">
            <button
              onClick={() => setSelectedIncident(null)}
              className="mb-4 text-cyan-400 hover:text-cyan-300"
            >
              ← Back to Reports
            </button>
            <div className="grid gap-6 md:grid-cols-2">
              <div>
                <Image
                  src={selectedIncident.images?.[0]?.url || "https://picsum.photos/800/500?grayscale"}
                  alt={selectedIncident.title}
                  width={800}
                  height={500}
                  className="w-full rounded-lg object-cover"
                />
              </div>
              <div>
                <h2 className="text-3xl font-bold text-white">
                  {selectedIncident.title}
                </h2>
                <div className="mt-5 space-y-3 text-base text-slate-300">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4" />
                    <span>{new Date(selectedIncident.createdAt).toLocaleString()}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4" />
                    <span>{selectedIncident.address || "Location unavailable"}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4" />
                    <span>Severity: {selectedIncident.severity}</span>
                  </div>
                </div>
                <p className="mt-5 text-base leading-8 text-slate-300">
                  {selectedIncident.description || "No detailed description provided."}
                </p>
                <div className="mt-6 grid grid-cols-2 gap-4">
                  <div className="rounded-lg bg-slate-800 p-5">
                    <div className="text-2xl font-bold text-cyan-400">
                      {selectedIncident.status}
                    </div>
                    <div className="text-base text-slate-400">Current status</div>
                  </div>
                  <div className="rounded-lg bg-slate-800 p-5">
                    <div className="text-2xl font-bold text-red-400">
                      {selectedIncident.severity}
                    </div>
                    <div className="text-base text-slate-400">Severity level</div>
                  </div>
                  <div className="rounded-lg bg-slate-800 p-5">
                    <div className="text-2xl font-bold text-green-400">
                      {selectedIncident.reporter?.name || "N/A"}
                    </div>
                    <div className="text-base text-slate-400">Reporter</div>
                  </div>
                  <div className="rounded-lg bg-slate-800 p-5">
                    <div className="text-base text-slate-300">
                      Report ID: <span className="font-mono">{selectedIncident.id}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </GlassPanel>
        ) : (
          <div className="mt-8 grid gap-7 md:grid-cols-2 lg:grid-cols-3">
            {loading ? <p className="text-base text-slate-300">Loading resolved incident reports...</p> : null}
            {error ? <p className="text-base text-rose-300">{error}</p> : null}
            {!loading && !error && resolvedIncidents.length === 0 ? (
              <p className="text-base text-slate-300">No resolved incidents found yet.</p>
            ) : null}
            {resolvedIncidents.map((incident) => (
              <div
                key={incident.id}
                className="cursor-pointer transition-transform hover:scale-105"
                onClick={() => setSelectedIncident(incident)}
              >
                <GlassPanel className="p-7">
                  <Image
                    src={incident.images?.[0]?.url || "https://picsum.photos/600/380?blur=1"}
                    alt={incident.title}
                    width={600}
                    height={380}
                    className="h-40 w-full rounded-lg object-cover"
                  />
                  <h3 className="mt-5 text-2xl font-semibold text-white">
                    {incident.title}
                  </h3>
                  <p className="mt-3 text-base text-slate-400">
                    {new Date(incident.createdAt).toLocaleDateString()} • {incident.address || "Unknown location"}
                  </p>
                  <p className="mt-3 text-base leading-8 text-slate-300">{incident.description || "No description provided."}</p>
                </GlassPanel>
              </div>
            ))}
          </div>
        )}
      </main>
    </CommandShell>
  );
}
