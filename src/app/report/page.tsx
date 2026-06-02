"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { type Socket } from "socket.io-client";
import { Activity, Siren, UploadCloud } from "lucide-react";

import CommandShell from "@/components/shell/CommandShell";
import GlassPanel from "@/components/ui/GlassPanel";
import SectionHeading from "@/components/ui/SectionHeading";
import LivePill from "@/components/ui/LivePill";
import { readAuthSession } from "@/lib/authSession";
import UploadZone from "@/components/reports/UploadZone";
import CameraCapture from "@/components/reports/CameraCapture";
import VideoRecorder from "@/components/reports/VideoRecorder";
import LocationTracker, {
  type GeoPoint,
} from "@/components/reports/LocationTracker";
import UploadProgress from "@/components/reports/UploadProgress";
import AIAnalysisPanel from "@/components/reports/AIAnalysisPanel";
import AIPipelineTimeline from "@/components/reports/AIPipelineTimeline";
import EmergencyAlertCard from "@/components/reports/EmergencyAlertCard";
import LiveIncidentFeed from "@/components/reports/LiveIncidentFeed";
import RescueRecommendationCard from "@/components/reports/RescueRecommendationCard";
import { createRealtimeSocket, resolveRealtimeBaseUrl } from "@/lib/socket-client";
import type {
  IntelligencePayload,
  PipelineRunStage,
} from "@/lib/ai/types";

type ReportResponse = {
  success: boolean;
  data?: {
    incident?: { id: string; title: string };
    analysisStatus?: string;
  };
};

type PipelineStatusPayload = {
  incidentId: string;
  status: "queued" | "running" | "completed" | "failed";
  stage?: PipelineRunStage | null;
  pipelineRunId?: string | null;
  error?: string | null;
};

const PIPELINE_STAGES: PipelineRunStage[] = [
  "queued",
  "processing_media",
  "running_models",
  "analyzing_severity",
  "generating_recommendations",
  "completed",
  "failed",
];

function isPipelineStage(s: string): s is PipelineRunStage {
  return PIPELINE_STAGES.includes(s as PipelineRunStage);
}

type EmergencyAlert = {
  id: string;
  incidentId?: string | null;
  title: string;
  message: string;
  priorityScore?: number | null;
  createdAt?: string;
};

type AIAnalysisRecord = {
  kind: string;
  incidentId?: string | null;
  outputJson?: IntelligencePayload | null;
};

function isObject(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object";
}

function resolveApiUrl(pathname: string) {
  const baseUrl = resolveRealtimeBaseUrl()?.replace(/\/$/, "");
  if (baseUrl) {
    return `${baseUrl}${pathname}`;
  }

  return pathname;
}

function asPipelineStatusPayload(value: unknown): PipelineStatusPayload | null {
  if (!isObject(value)) return null;
  if (typeof value.incidentId !== "string") return null;
  const st = value.status;
  if (
    st !== "queued" &&
    st !== "running" &&
    st !== "completed" &&
    st !== "failed"
  ) {
    return null;
  }
  const stageRaw = value.stage;
  const stage =
    typeof stageRaw === "string" && isPipelineStage(stageRaw)
      ? stageRaw
      : null;
  return {
    incidentId: value.incidentId,
    status: st,
    stage,
    pipelineRunId:
      typeof value.pipelineRunId === "string" ? value.pipelineRunId : null,
    error: typeof value.error === "string" ? value.error : null,
  };
}

function asEmergencyAlert(value: unknown): EmergencyAlert | null {
  if (!isObject(value)) return null;
  if (typeof value.title !== "string" || typeof value.message !== "string")
    return null;
  return {
    id: typeof value.id === "string" ? value.id : `${Date.now()}`,
    incidentId: typeof value.incidentId === "string" ? value.incidentId : null,
    title: value.title,
    message: value.message,
    priorityScore:
      typeof value.priorityScore === "number" ? value.priorityScore : null,
    createdAt:
      typeof value.createdAt === "string" ? value.createdAt : undefined,
  };
}

function asAIAnalysisRecord(value: unknown): AIAnalysisRecord | null {
  if (!isObject(value)) return null;
  if (typeof value.kind !== "string") return null;
  return {
    kind: value.kind,
    incidentId: typeof value.incidentId === "string" ? value.incidentId : null,
    outputJson: isObject(value.outputJson)
      ? (value.outputJson as IntelligencePayload)
      : null,
  };
}

function postReport({
  token,
  file,
  title,
  description,
  location,
  onProgress,
}: {
  token: string;
  file: File;
  title: string;
  description: string;
  location: GeoPoint;
  onProgress: (pct: number) => void;
}) {
  return new Promise<ReportResponse>((resolve, reject) => {
    const form = new FormData();
    form.append("media", file);
    form.append("title", title);
    form.append("description", description);
    form.append("latitude", String(location.latitude));
    form.append("longitude", String(location.longitude));

    const xhr = new XMLHttpRequest();
    xhr.open("POST", resolveApiUrl("/api/reports"));
    xhr.responseType = "text";
    xhr.timeout = 120000;
    xhr.withCredentials = true;
    xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    xhr.upload.onprogress = (evt) => {
      if (!evt.lengthComputable) return;
      const pct = Math.round((evt.loaded / evt.total) * 100);
      onProgress(pct);
    };
    xhr.onload = () => {
      const rawText = xhr.responseText || "";
      let payload: ReportResponse | { message?: string } | null = null;

      if (rawText) {
        try {
          payload = JSON.parse(rawText) as ReportResponse | { message?: string };
        } catch {
          payload = null;
        }
      }

      if (xhr.status < 200 || xhr.status >= 300) {
        const serverMessage =
          payload &&
          "message" in payload &&
          typeof payload.message === "string" &&
          payload.message.trim()
            ? payload.message
            : rawText.trim();

        reject(
          new Error(
            serverMessage || `Report upload failed with status ${xhr.status}.`,
          ),
        );
        return;
      }

      if (!payload || !("success" in payload)) {
        reject(new Error("Server returned an invalid response for this report."));
        return;
      }

      resolve(payload);
    };
    xhr.onerror = () =>
      reject(
        new Error("Could not reach the report server. Check that port 5000 is running."),
      );
    xhr.ontimeout = () =>
      reject(new Error("Report upload timed out before the server responded."));
    xhr.onabort = () => reject(new Error("Report upload was cancelled."));
    xhr.send(form);
  });
}

export default function ReportPage() {
  const session = readAuthSession();
  const token = session?.token || "";

  const [title, setTitle] = useState("Emergency report");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState<GeoPoint | null>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadPct, setUploadPct] = useState<number>(0);
  const [isUploading, setIsUploading] = useState(false);
  const [incidentId, setIncidentId] = useState<string | null>(null);

  const [pipelineStatus, setPipelineStatus] = useState<
    "idle" | "queued" | "running" | "completed" | "failed"
  >("idle");
  const [pipelineError, setPipelineError] = useState<string | null>(null);
  const [pipelineStage, setPipelineStage] = useState<PipelineRunStage | null>(
    null,
  );

  const [intelligence, setIntelligence] = useState<IntelligencePayload | null>(
    null,
  );
  const [emergencyAlert, setEmergencyAlert] = useState<EmergencyAlert | null>(
    null,
  );

  const socketRef = useRef<Socket | null>(null);
  const socketTarget = useMemo(() => resolveRealtimeBaseUrl(), []);

  useEffect(() => {
    if (!token) return;
    let socket: Socket | null = null;
    try {
      socket = createRealtimeSocket(token);
    } catch {
      socket = null;
    }

    socketRef.current = socket;

    socket?.on("ai:pipeline:status", (raw: unknown) => {
      const payload = asPipelineStatusPayload(raw);
      if (!payload || payload.incidentId !== incidentId) return;
      setPipelineStatus(payload.status);
      setPipelineError(payload.error || null);
      if (payload.stage) setPipelineStage(payload.stage);
      if (payload.status === "completed") setPipelineStage("completed");
      if (payload.status === "failed") setPipelineStage("failed");
    });

    socket?.on("ai:prediction:updated", (raw: unknown) => {
      if (!isObject(raw)) return;
      if (typeof raw.incidentId !== "string" || raw.incidentId !== incidentId)
        return;
      const intel = raw.intelligence;
      if (intel && typeof intel === "object") {
        setIntelligence(intel as IntelligencePayload);
      }
    });

    socket?.on("ai:analysis:created", (raw: unknown) => {
      const analysis = asAIAnalysisRecord(raw);
      if (!analysis || analysis.kind !== "multi_model_intelligence") return;
      if (
        analysis.incidentId &&
        incidentId &&
        analysis.incidentId !== incidentId
      )
        return;
      setIntelligence(analysis.outputJson || null);
    });

    socket?.on("alert:emergency", (raw: unknown) => {
      const alert = asEmergencyAlert(raw);
      if (!alert) return;
      if (alert.incidentId && incidentId && alert.incidentId !== incidentId)
        return;
      setEmergencyAlert(alert);
    });

    return () => {
      socket?.disconnect();
      socketRef.current = null;
    };
  }, [token, socketTarget, incidentId]);

  async function handleSubmit() {
    if (!token) {
      setPipelineError("Please log in to submit a report.");
      return;
    }
    if (!location) {
      setPipelineError("GPS location is required.");
      return;
    }
    if (!selectedFile) {
      setPipelineError("Attach an image or a video.");
      return;
    }

    setIsUploading(true);
    setUploadPct(0);
    setPipelineStatus("queued");
    setPipelineStage("queued");
    setPipelineError(null);
    setIntelligence(null);
    setEmergencyAlert(null);

    try {
      const response = await postReport({
        token,
        file: selectedFile,
        title,
        description,
        location,
        onProgress: setUploadPct,
      });

      const id = response?.data?.incident?.id ?? null;
      setIncidentId(id);
      const s = response?.data?.analysisStatus;
      setPipelineStatus(
        s === "queued" || s === "running" || s === "completed" || s === "failed"
          ? s
          : "queued",
      );
    } catch (err: unknown) {
      setPipelineStatus("failed");
      setPipelineError(
        err instanceof Error ? err.message : "Failed to upload report.",
      );
    } finally {
      setIsUploading(false);
    }
  }

  return (
    <CommandShell>
      <main className="resq-shell pb-20 pt-8 lg:pt-10">
        <section className="grid gap-7 xl:grid-cols-[1.1fr_0.9fr]">
          <GlassPanel className="p-7 sm:p-9">
            <SectionHeading
              eyebrow="AI emergency reporting"
              title="Multi-model disaster intelligence intake"
              description="Upload or capture media, auto-attach GPS, run multi-model analysis, and broadcast live alerts to the command center."
            />

            <div className="mt-7 grid gap-5 md:grid-cols-2">
              <div className="rounded-3xl border border-white/10 bg-slate-950/55 p-6">
                <p className="text-sm uppercase tracking-[0.24em] text-slate-400">
                  Report details
                </p>
                <div className="mt-4 grid gap-3">
                  <input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full rounded-2xl border border-white/10 bg-white/5 px-5 py-4 text-base text-white outline-none placeholder:text-slate-400 focus:border-cyan-400/50"
                    placeholder="Incident title"
                  />
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="min-h-28 w-full resize-y rounded-2xl border border-white/10 bg-white/5 px-5 py-4 text-base text-white outline-none placeholder:text-slate-400 focus:border-cyan-400/50"
                    placeholder="Field notes, hazards, victims, route blockers…"
                  />
                </div>
              </div>

              <div className="rounded-3xl border border-white/10 bg-slate-950/55 p-6">
                <p className="text-sm uppercase tracking-[0.24em] text-slate-400">
                  Location lock
                </p>
                <div className="mt-4">
                  <LocationTracker value={location} onChange={setLocation} />
                </div>
              </div>
            </div>

            <div className="mt-6 grid gap-4 lg:grid-cols-3">
              <div className="lg:col-span-2">
                <UploadZone file={selectedFile} onChange={setSelectedFile} />
              </div>
              <div className="grid gap-4">
                <CameraCapture onCapture={setSelectedFile} />
                <VideoRecorder onRecord={setSelectedFile} />
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <LivePill
                  label={
                    pipelineStatus === "running"
                      ? "AI pipeline live"
                      : pipelineStatus === "completed"
                        ? "Analysis complete"
                        : "Awaiting upload"
                  }
                />
                {incidentId ? (
                  <div className="flex flex-wrap items-center gap-3 text-sm text-slate-300">
                    <p>
                      Incident ID{" "}
                      <span className="font-mono text-slate-200">{incidentId}</span>
                    </p>
                    <Link
                      href="/track"
                      className="text-xs font-semibold uppercase tracking-[0.18em] text-cyan-200 hover:text-cyan-100"
                    >
                      Track updates
                    </Link>
                  </div>
                ) : null}
              </div>

              <button
                onClick={handleSubmit}
                disabled={isUploading || !selectedFile || !location}
                className="inline-flex items-center gap-2 rounded-full bg-cyan-300 px-6 py-3.5 text-base font-semibold text-slate-950 transition hover:bg-cyan-200 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isUploading ? (
                  <Activity className="h-4 w-4 animate-spin" />
                ) : (
                  <UploadCloud className="h-4 w-4" />
                )}
                Submit AI report
              </button>
            </div>

            <div className="mt-5">
              <UploadProgress value={uploadPct} active={isUploading} />
            </div>

            {pipelineError ? (
              <div className="mt-4 rounded-3xl border border-rose-500/30 bg-rose-500/10 p-5 text-base text-rose-100">
                {pipelineError}
              </div>
            ) : null}

            <div className="mt-6">
              <AIAnalysisPanel
                status={pipelineStatus}
                intelligence={intelligence}
              />
            </div>

            <div className="mt-4">
              <RescueRecommendationCard intelligence={intelligence} />
            </div>
          </GlassPanel>

          <div className="grid gap-6">
            <AIPipelineTimeline
              stage={pipelineStage}
              status={pipelineStatus}
              error={pipelineError}
            />
            <EmergencyAlertCard alert={emergencyAlert} />
            <LiveIncidentFeed />
            <GlassPanel className="p-7">
              <p className="text-sm uppercase tracking-[0.24em] text-slate-400">
                Broadcast channels
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {[
                  { label: "Incident feed", icon: Activity },
                  { label: "Emergency siren", icon: Siren },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <span
                      key={item.label}
                      className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-slate-200"
                    >
                      <Icon className="h-3.5 w-3.5 text-cyan-200" />
                      {item.label}
                    </span>
                  );
                })}
              </div>
            </GlassPanel>
          </div>
        </section>
      </main>
    </CommandShell>
  );
}
