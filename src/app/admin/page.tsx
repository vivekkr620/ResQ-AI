"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  BrainCircuit,
  CheckCircle2,
  Clock3,
  MapPin,
  RefreshCw,
  Shield,
  Truck,
  XCircle,
} from "lucide-react";

import RealtimeAlertOverlay from "@/components/dashboard/RealtimeAlertOverlay";
import CommandShell from "@/components/shell/CommandShell";
import GlassPanel from "@/components/ui/GlassPanel";
import ProgressBar from "@/components/ui/ProgressBar";
import StatusBadge from "@/components/ui/StatusBadge";
import { useAuthSession } from "@/hooks/useAuthSession";
import { useLiveIncidents } from "@/hooks/useLiveIncidents";
import {
  assignMission,
  fetchRescueTeams,
  type IncidentStatus,
  type RescueTeamRecord,
  updateIncident,
} from "@/lib/dms-api";
import { getIncidentSeverityTone, getIncidentStatusLabel, getIncidentStatusTone } from "@/lib/incident-status";
import { getDisasterIcon } from "@/lib/ai/emergencyRecommendation";

type FilterValue = "all" | "critical" | "high" | "medium" | "low";

export default function AdminCommandCenterPage() {
  const session = useAuthSession();
  const isAdmin = session?.role?.toLowerCase() === "admin";
  const { incidents, loading, error, setIncidents } = useLiveIncidents();

  const [selectedIncidentId, setSelectedIncidentId] = useState<string | null>(null);
  const [severityFilter, setSeverityFilter] = useState<FilterValue>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [teams, setTeams] = useState<RescueTeamRecord[]>([]);
  const [selectedTeamId, setSelectedTeamId] = useState("");
  const [assignmentNotes, setAssignmentNotes] = useState("");
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  function selectIncident(incidentId: string) {
    setSelectedIncidentId(incidentId);
    setActionError(null);

    if (typeof window === "undefined") {
      return;
    }

    const nextHash = `#${incidentId}`;
    if (window.location.hash !== nextHash) {
      window.history.replaceState(null, "", nextHash);
    }
  }

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const syncSelectionFromHash = () => {
      const hashedId = window.location.hash.replace(/^#/, "");
      if (hashedId) {
        setSelectedIncidentId(hashedId);
      }
    };

    syncSelectionFromHash();
    window.addEventListener("hashchange", syncSelectionFromHash);

    return () => {
      window.removeEventListener("hashchange", syncSelectionFromHash);
    };
  }, []);

  useEffect(() => {
    if (!isAdmin) return;

    let active = true;
    void fetchRescueTeams()
      .then((rows) => {
        if (!active) return;
        setTeams(rows);
        if (rows[0]?.id) setSelectedTeamId(rows[0].id);
      })
      .catch(() => undefined);

    return () => {
      active = false;
    };
  }, [isAdmin]);

  const filteredIncidents = useMemo(() => {
    return incidents.filter((incident) => {
      if (severityFilter !== "all" && incident.severity !== severityFilter) {
        return false;
      }

      if (!searchQuery.trim()) {
        return true;
      }

      const query = searchQuery.toLowerCase();
      return [
        incident.title,
        incident.description,
        incident.disasterType,
        incident.address,
        incident.reporterName,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(query);
    });
  }, [incidents, searchQuery, severityFilter]);

  useEffect(() => {
    if (!filteredIncidents.length) {
      setSelectedIncidentId(null);
      return;
    }

    if (typeof window !== "undefined" && window.location.hash) {
      const hashedId = window.location.hash.replace(/^#/, "");
      if (filteredIncidents.some((incident) => incident.id === hashedId)) {
        setSelectedIncidentId(hashedId);
        return;
      }
    }

    if (!selectedIncidentId || !filteredIncidents.some((incident) => incident.id === selectedIncidentId)) {
      setSelectedIncidentId(filteredIncidents[0].id);
    }
  }, [filteredIncidents, selectedIncidentId]);

  const selectedIncident =
    filteredIncidents.find((incident) => incident.id === selectedIncidentId) || null;
  const hasSelectedIncidentCoordinates =
    selectedIncident != null &&
    Number.isFinite(selectedIncident.latitude) &&
    Number.isFinite(selectedIncident.longitude);

  const stats = useMemo(
    () => ({
      total: incidents.length,
      pending: incidents.filter((incident) => incident.status === "reported").length,
      accepted: incidents.filter((incident) => incident.status === "verified").length,
      active: incidents.filter((incident) => incident.status === "in_progress").length,
      resolved: incidents.filter((incident) => incident.status === "resolved").length,
    }),
    [incidents],
  );

  async function handleStatusChange(status: IncidentStatus) {
    if (!selectedIncident) return;

    setActionError(null);
    setActionLoading(status);
    try {
      const updated = await updateIncident(selectedIncident.id, { status });
      setIncidents((previous) =>
        [updated, ...previous.filter((incident) => incident.id !== updated.id)].sort(
          (left, right) =>
            new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime(),
        ),
      );
    } catch (statusError) {
      setActionError(
        statusError instanceof Error ? statusError.message : "Unable to update incident status.",
      );
    } finally {
      setActionLoading(null);
    }
  }

  async function handleAssignMission() {
    if (!selectedIncident) return;

    setActionError(null);
    setActionLoading("assign");
    try {
      await assignMission({
        incidentId: selectedIncident.id,
        teamId: selectedTeamId || null,
        notes: assignmentNotes || null,
      });
      setAssignmentNotes("");
    } catch (assignmentError) {
      setActionError(
        assignmentError instanceof Error ? assignmentError.message : "Unable to dispatch rescue team.",
      );
    } finally {
      setActionLoading(null);
    }
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-slate-950 px-6 py-10 text-white">
        <div className="mx-auto max-w-3xl rounded-3xl border border-white/10 bg-white/5 p-8 text-center">
          <Shield className="mx-auto h-10 w-10 text-cyan-300" />
          <h1 className="mt-4 text-2xl font-bold">Admin access required</h1>
          <p className="mt-2 text-slate-300">
            This command-center workflow is restricted to administrator accounts.
          </p>
        </div>
      </div>
    );
  }

  return (
    <CommandShell>
      <RealtimeAlertOverlay />
      <div className="resq-shell px-6 pb-20 pt-8 lg:px-8 lg:pt-10">
        <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="flex items-center gap-3 text-2xl font-bold text-white">
              <BrainCircuit className="h-8 w-8 text-cyan-400" />
              Admin Command Center
            </h1>
            <p className="mt-1 text-slate-400">
              Live incident triage, AI-assisted review, and rescue dispatch workflow.
            </p>
          </div>
          <div className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-slate-300">
            {loading ? "Syncing live incidents…" : `${incidents.length} incidents in command feed`}
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
          <AdminStatCard icon={BrainCircuit} label="Total" value={stats.total} tone="cyan" />
          <AdminStatCard icon={Clock3} label="Pending" value={stats.pending} tone="amber" />
          <AdminStatCard icon={CheckCircle2} label="Accepted" value={stats.accepted} tone="cyan" />
          <AdminStatCard icon={Truck} label="In Progress" value={stats.active} tone="red" />
          <AdminStatCard icon={Shield} label="Resolved" value={stats.resolved} tone="emerald" />
        </div>

        <GlassPanel className="p-4">
          <div className="flex flex-col gap-3 lg:flex-row">
            <input
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search incident title, disaster type, reporter, or location"
              className="flex-1 rounded-2xl border border-white/10 bg-slate-950/75 px-4 py-3 text-white outline-none placeholder:text-slate-500 focus:border-cyan-300/30"
            />
            <select
              value={severityFilter}
              onChange={(event) => setSeverityFilter(event.target.value as FilterValue)}
              className="rounded-2xl border border-white/10 bg-slate-950/75 px-4 py-3 text-white outline-none"
            >
              <option value="all">All severities</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>
        </GlassPanel>

        <div className="grid gap-6 xl:grid-cols-[0.86fr_1.14fr]">
          <GlassPanel className="p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-white">Live Incident Feed</h2>
              {loading ? <RefreshCw className="h-4 w-4 animate-spin text-cyan-300" /> : null}
            </div>
            {error ? <p className="mt-4 text-sm text-rose-300">{error}</p> : null}
            <div className="mt-4 space-y-3">
              {filteredIncidents.map((incident) => (
                <button
                  key={incident.id}
                  onClick={() => selectIncident(incident.id)}
                  className={`w-full rounded-3xl border p-4 text-left transition ${
                    incident.id === selectedIncidentId
                      ? "border-cyan-300/40 bg-cyan-400/10"
                      : "border-white/10 bg-slate-950/55 hover:border-white/20"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <span className="text-2xl">{getDisasterIcon(incident.disasterType || "unknown")}</span>
                      <div>
                        <p className="font-medium text-white">{incident.title}</p>
                        <p className="mt-1 text-xs text-slate-400">
                          {new Date(incident.createdAt).toLocaleString()}
                        </p>
                        <p className="mt-2 line-clamp-2 text-sm text-slate-300">
                          {incident.description || "No description provided."}
                        </p>
                      </div>
                    </div>
                    <StatusBadge
                      label={incident.severityLabel || incident.severity}
                      tone={getIncidentSeverityTone(incident.severity)}
                    />
                  </div>
                  <div className="mt-4 flex flex-wrap items-center gap-2 text-xs uppercase tracking-[0.18em] text-slate-400">
                    <span>{incident.disasterType || "pending classification"}</span>
                    <span>{incident.address || "location pending"}</span>
                    <span>{incident.confidence ? `${incident.confidence.toFixed(0)}% confidence` : "AI pending"}</span>
                  </div>
                  <div className="mt-3">
                    <span
                      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                        getIncidentStatusTone(incident.status) === "amber"
                          ? "bg-amber-400/15 text-amber-200"
                          : getIncidentStatusTone(incident.status) === "emerald"
                            ? "bg-emerald-400/15 text-emerald-200"
                            : getIncidentStatusTone(incident.status) === "red"
                              ? "bg-red-400/15 text-red-200"
                              : "bg-cyan-400/15 text-cyan-200"
                      }`}
                    >
                      {incident.statusLabel || getIncidentStatusLabel(incident.status)}
                    </span>
                  </div>
                </button>
              ))}
              {!loading && filteredIncidents.length === 0 ? (
                <p className="rounded-3xl border border-white/10 bg-slate-950/55 p-4 text-sm text-slate-300">
                  No incidents matched the current filters.
                </p>
              ) : null}
            </div>
          </GlassPanel>

          <GlassPanel className="p-6">
            {selectedIncident ? (
              <div className="space-y-6">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="flex items-start gap-4">
                    <span className="text-5xl">{getDisasterIcon(selectedIncident.disasterType || "unknown")}</span>
                    <div>
                      <h2 className="text-2xl font-bold text-white">{selectedIncident.title}</h2>
                      <p className="mt-1 text-sm text-slate-400">
                        Reported by {selectedIncident.reporterName || "Unknown reporter"} ·{" "}
                        {new Date(selectedIncident.createdAt).toLocaleString()}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <StatusBadge
                      label={selectedIncident.severityLabel || selectedIncident.severity}
                      tone={getIncidentSeverityTone(selectedIncident.severity)}
                    />
                    <span
                      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                        getIncidentStatusTone(selectedIncident.status) === "amber"
                          ? "bg-amber-400/15 text-amber-200"
                          : getIncidentStatusTone(selectedIncident.status) === "emerald"
                            ? "bg-emerald-400/15 text-emerald-200"
                            : getIncidentStatusTone(selectedIncident.status) === "red"
                              ? "bg-red-400/15 text-red-200"
                              : "bg-cyan-400/15 text-cyan-200"
                      }`}
                    >
                      {selectedIncident.statusLabel || getIncidentStatusLabel(selectedIncident.status)}
                    </span>
                  </div>
                </div>

                <p className="text-slate-300">
                  {selectedIncident.description || "No detailed description was provided with this incident."}
                </p>

                <div className="grid gap-4 md:grid-cols-4">
                  <MetricTile
                    label="AI Confidence"
                    value={
                      selectedIncident.confidence != null
                        ? `${selectedIncident.confidence.toFixed(1)}%`
                        : "Pending"
                    }
                  />
                  <MetricTile
                    label="Risk Level"
                    value={selectedIncident.riskLevel || "Pending"}
                  />
                  <MetricTile
                    label="Emergency Level"
                    value={
                      selectedIncident.emergencyLevel != null
                        ? `Level ${selectedIncident.emergencyLevel}`
                        : "Pending"
                    }
                  />
                  <MetricTile
                    label="Risk Radius"
                    value={
                      selectedIncident.riskRadiusM != null
                        ? `${selectedIncident.riskRadiusM}m`
                        : "Pending"
                    }
                  />
                </div>

                <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
                  <div className="space-y-4">
                    <GlassPanel className="p-4">
                      <p className="text-xs uppercase tracking-[0.22em] text-slate-400">
                        Location intelligence
                      </p>
                      <div className="mt-3 space-y-2 text-sm text-slate-300">
                        <p className="flex items-center gap-2">
                          <MapPin className="h-4 w-4 text-cyan-300" />
                          {selectedIncident.address || "Location unavailable"}
                        </p>
                        {hasSelectedIncidentCoordinates ? (
                          <>
                            <p className="font-mono text-xs text-slate-400">
                              {selectedIncident.latitude.toFixed(5)}, {selectedIncident.longitude.toFixed(5)}
                            </p>
                            <a
                              href={`https://www.google.com/maps?q=${selectedIncident.latitude},${selectedIncident.longitude}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex text-xs font-semibold uppercase tracking-[0.18em] text-cyan-200 hover:text-cyan-100"
                            >
                              Open in Google Maps
                            </a>
                          </>
                        ) : (
                          <p className="text-xs text-slate-500">
                            Exact coordinates are not available for this incident yet.
                          </p>
                        )}
                      </div>
                    </GlassPanel>

                    <GlassPanel className="p-4">
                      <p className="text-xs uppercase tracking-[0.22em] text-slate-400">
                        Incident timeline
                      </p>
                      <div className="mt-4 space-y-3">
                        {selectedIncident.timeline?.map((step) => (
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
                                    ? "Awaiting action"
                                    : "Skipped"}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </GlassPanel>

                    {(selectedIncident.images?.length || selectedIncident.videos?.length) ? (
                      <GlassPanel className="p-4">
                        <p className="text-xs uppercase tracking-[0.22em] text-slate-400">
                          Uploaded media
                        </p>
                        <div className="mt-4 grid gap-3 sm:grid-cols-2">
                          {selectedIncident.images?.map((image) => (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              key={image.id}
                              src={image.url}
                              alt={selectedIncident.title}
                              className="h-40 w-full rounded-2xl object-cover"
                            />
                          ))}
                          {selectedIncident.videos?.map((videoUrl) => (
                            <video
                              key={videoUrl}
                              src={videoUrl}
                              controls
                              className="h-40 w-full rounded-2xl object-cover"
                            />
                          ))}
                        </div>
                      </GlassPanel>
                    ) : null}
                  </div>

                  <div className="space-y-4">
                    <GlassPanel className="p-4">
                      <p className="text-xs uppercase tracking-[0.22em] text-slate-400">
                        AI analysis
                      </p>
                      <div className="mt-4 space-y-4">
                        <div>
                          <div className="mb-2 flex items-center justify-between text-sm">
                            <span className="text-slate-300">Classification confidence</span>
                            <span className="font-medium text-white">
                              {selectedIncident.confidence != null
                                ? `${selectedIncident.confidence.toFixed(1)}%`
                                : "Pending"}
                            </span>
                          </div>
                          <ProgressBar value={selectedIncident.confidence || 0} tone="cyan" />
                        </div>
                        <div className="rounded-2xl border border-white/10 bg-slate-950/55 p-4 text-sm text-slate-300">
                          <p className="font-medium text-white">
                            {selectedIncident.disasterType || "Awaiting AI classification"}
                          </p>
                          <p className="mt-2">
                            {selectedIncident.aiAnalysis?.recommendedAction ||
                              selectedIncident.recommendations?.summary ||
                              "AI recommendation will appear after analysis completes."}
                          </p>
                        </div>
                      </div>
                    </GlassPanel>

                    <GlassPanel className="p-4">
                      <p className="text-xs uppercase tracking-[0.22em] text-slate-400">
                        Command actions
                      </p>
                      <div className="mt-4 grid gap-3 sm:grid-cols-2">
                        <ActionButton
                          label="Accept Incident"
                          tone="cyan"
                          icon={CheckCircle2}
                          loading={actionLoading === "verified"}
                          onClick={() => handleStatusChange("verified")}
                        />
                        <ActionButton
                          label="Reject Incident"
                          tone="red"
                          icon={XCircle}
                          loading={actionLoading === "cancelled"}
                          onClick={() => handleStatusChange("cancelled")}
                        />
                        <ActionButton
                          label="Mark In Progress"
                          tone="amber"
                          icon={Truck}
                          loading={actionLoading === "in_progress"}
                          onClick={() => handleStatusChange("in_progress")}
                        />
                        <ActionButton
                          label="Resolve Incident"
                          tone="emerald"
                          icon={Shield}
                          loading={actionLoading === "resolved"}
                          onClick={() => handleStatusChange("resolved")}
                        />
                      </div>

                      <div className="mt-5 space-y-3">
                        <select
                          value={selectedTeamId}
                          onChange={(event) => setSelectedTeamId(event.target.value)}
                          className="w-full rounded-2xl border border-white/10 bg-slate-950/75 px-4 py-3 text-sm text-white outline-none"
                        >
                          <option value="">Dispatch without named team</option>
                          {teams.map((team) => (
                            <option key={team.id} value={team.id}>
                              {team.name}
                            </option>
                          ))}
                        </select>
                        <textarea
                          value={assignmentNotes}
                          onChange={(event) => setAssignmentNotes(event.target.value)}
                          placeholder="Dispatch notes, staging instructions, route hazards"
                          className="min-h-24 w-full rounded-2xl border border-white/10 bg-slate-950/75 px-4 py-3 text-sm text-white outline-none placeholder:text-slate-500"
                        />
                        <button
                          onClick={handleAssignMission}
                          disabled={actionLoading === "assign"}
                          className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-cyan-300 px-4 py-3 font-semibold text-slate-950 transition hover:bg-cyan-200 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {actionLoading === "assign" ? (
                            <RefreshCw className="h-4 w-4 animate-spin" />
                          ) : (
                            <Truck className="h-4 w-4" />
                          )}
                          Dispatch Rescue Team
                        </button>
                      </div>
                    </GlassPanel>

                    <GlassPanel className="p-4">
                      <p className="text-xs uppercase tracking-[0.22em] text-slate-400">
                        Rescue workflow
                      </p>
                      <div className="mt-4 space-y-3">
                        {selectedIncident.latestMission ? (
                          <div className="rounded-2xl border border-white/10 bg-slate-950/55 p-4 text-sm text-slate-300">
                            <p className="font-medium text-white">
                              Latest mission · {selectedIncident.latestMission.status.replace(/_/g, " ")}
                            </p>
                            <p className="mt-2">
                              Team: {selectedIncident.latestMission.team?.name || "Not assigned"}
                            </p>
                            <p className="mt-1">
                              Assignee: {selectedIncident.latestMission.assignee?.name || "Pending"}
                            </p>
                            <p className="mt-1 text-xs text-slate-400">
                              {new Date(selectedIncident.latestMission.createdAt).toLocaleString()}
                            </p>
                          </div>
                        ) : (
                          <p className="text-sm text-slate-400">
                            No rescue mission assigned yet.
                          </p>
                        )}
                      </div>
                    </GlassPanel>
                  </div>
                </div>

                {actionError ? (
                  <p className="rounded-2xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-100">
                    {actionError}
                  </p>
                ) : null}
              </div>
            ) : (
              <div className="flex min-h-96 items-center justify-center text-slate-400">
                Select an incident to begin admin review.
              </div>
            )}
          </GlassPanel>
        </div>
        </div>
      </div>
    </CommandShell>
  );
}

function AdminStatCard({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: typeof BrainCircuit;
  label: string;
  value: number;
  tone: "cyan" | "amber" | "red" | "emerald";
}) {
  const toneClass = {
    cyan: "bg-cyan-400/12 text-cyan-200",
    amber: "bg-amber-400/12 text-amber-200",
    red: "bg-red-400/12 text-red-200",
    emerald: "bg-emerald-400/12 text-emerald-200",
  }[tone];

  return (
    <GlassPanel className="p-4">
      <div className="flex items-center gap-3">
        <div className={`flex h-10 w-10 items-center justify-center rounded-2xl ${toneClass}`}>
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <p className="text-xs uppercase tracking-[0.22em] text-slate-400">{label}</p>
          <p className="text-2xl font-bold text-white">{value}</p>
        </div>
      </div>
    </GlassPanel>
  );
}

function MetricTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-3xl border border-white/10 bg-slate-950/55 p-4">
      <p className="text-xs uppercase tracking-[0.22em] text-slate-400">{label}</p>
      <p className="mt-2 text-lg font-semibold text-white">{value}</p>
    </div>
  );
}

function ActionButton({
  label,
  tone,
  icon: Icon,
  loading,
  onClick,
}: {
  label: string;
  tone: "cyan" | "amber" | "red" | "emerald";
  icon: typeof AlertTriangle;
  loading?: boolean;
  onClick: () => void;
}) {
  const toneClass = {
    cyan: "bg-cyan-300 text-slate-950 hover:bg-cyan-200",
    amber: "bg-amber-300 text-slate-950 hover:bg-amber-200",
    red: "bg-red-400 text-white hover:bg-red-300",
    emerald: "bg-emerald-400 text-slate-950 hover:bg-emerald-300",
  }[tone];

  return (
    <button
      onClick={onClick}
      disabled={loading}
      className={`inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${toneClass}`}
    >
      {loading ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Icon className="h-4 w-4" />}
      {label}
    </button>
  );
}
