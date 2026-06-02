"use client";

import { BrainCircuit, Radar, TriangleAlert } from "lucide-react";

import ConfidenceIndicator from "./ConfidenceIndicator";
import SeverityHeatMeter from "./SeverityHeatMeter";
import type { IntelligencePayload, RankedPrediction } from "@/lib/ai/types";

export type { IntelligencePayload };

type Props = {
  status: "idle" | "queued" | "running" | "completed" | "failed";
  intelligence: IntelligencePayload | null;
};

function getVictimConfidence(breakdown: unknown): number | null {
  if (!breakdown || typeof breakdown !== "object") return null;
  const b = breakdown as Record<string, unknown>;
  const victims = b["victims"];
  if (!victims || typeof victims !== "object") return null;
  const v = victims as Record<string, unknown>;
  const conf = v["confidence"];
  return typeof conf === "number" ? conf : null;
}

function getRanked(breakdown: unknown): RankedPrediction[] {
  if (!breakdown || typeof breakdown !== "object") return [];
  const b = breakdown as Record<string, unknown>;
  const d = b["disaster"];
  if (!d || typeof d !== "object") return [];
  const ranked = (d as Record<string, unknown>)["rankedTopK"];
  return Array.isArray(ranked) ? (ranked as RankedPrediction[]) : [];
}

function getSeverityMeta(breakdown: unknown): {
  label?: string;
  riskRadiusM?: number;
  emergencyLevel?: number;
} {
  if (!breakdown || typeof breakdown !== "object") return {};
  const s = (breakdown as Record<string, unknown>)["severity"];
  if (!s || typeof s !== "object") return {};
  const o = s as Record<string, unknown>;
  return {
    label: typeof o.severityLabel === "string" ? o.severityLabel : undefined,
    riskRadiusM:
      typeof o.riskRadiusM === "number" ? o.riskRadiusM : undefined,
    emergencyLevel:
      typeof o.emergencyLevel === "number" ? o.emergencyLevel : undefined,
  };
}

export default function AIAnalysisPanel({ status, intelligence }: Props) {
  const disasterType = intelligence?.disasterType ?? "pending";
  const severity = intelligence?.severity ?? null;
  const victims = intelligence?.victimsDetected ?? null;
  const risk = intelligence?.riskLevel ?? null;
  const ranked = getRanked(intelligence?.breakdown);
  const sevMeta = getSeverityMeta(intelligence?.breakdown);

  return (
    <div className="rounded-3xl border border-white/10 bg-slate-950/55 p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.24em] text-slate-400">
            AI analysis dashboard
          </p>
          <p className="mt-2 text-lg font-semibold text-white">
            {status === "running"
              ? "Analyzing…"
              : status === "completed"
                ? "Intelligence ready"
                : status === "failed"
                  ? "Analysis failed"
                  : "Queued"}
          </p>
        </div>
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-cyan-400/12 text-cyan-200">
          {status === "failed" ? (
            <TriangleAlert className="h-5 w-5" />
          ) : status === "running" ? (
            <Radar className="h-5 w-5 animate-pulse" />
          ) : (
            <BrainCircuit className="h-5 w-5" />
          )}
        </div>
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-3">
        <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
          <p className="text-xs text-slate-400">Disaster type</p>
          <p className="mt-1 text-sm font-semibold text-white">{disasterType}</p>
          <p className="mt-1 text-xs text-slate-400">
            Risk: <span className="text-slate-200">{risk ?? "pending"}</span>
          </p>
          {sevMeta.label ? (
            <p className="mt-1 text-xs text-cyan-200/90">
              Severity profile: {sevMeta.label}
              {sevMeta.emergencyLevel != null
                ? ` · Emergency L${sevMeta.emergencyLevel}`
                : ""}
              {sevMeta.riskRadiusM != null
                ? ` · ~${Math.round(sevMeta.riskRadiusM)}m radius`
                : ""}
            </p>
          ) : null}
        </div>
        <SeverityHeatMeter
          severity={severity}
          priorityScore={intelligence?.priorityScore ?? null}
        />
        <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
          <p className="text-xs text-slate-400">Victim signal</p>
          <p className="mt-1 text-sm font-semibold text-white">
            {victims == null
              ? "pending"
              : victims
                ? "detected"
                : "none detected"}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Escalation score from severity + risk + victims.
          </p>
        </div>
      </div>

      {ranked.length > 0 ? (
        <div className="mt-4 rounded-2xl border border-white/10 bg-white/5 p-4">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">
            Model ranking (top matches)
          </p>
          <ul className="mt-2 space-y-2">
            {ranked.slice(0, 6).map((r, i) => (
              <li
                key={`${r.disasterType}-${i}`}
                className="flex items-center justify-between gap-2 text-sm text-slate-200"
              >
                <span className="font-medium capitalize">{r.disasterType}</span>
                <span className="font-mono text-cyan-200/90">
                  {Math.round((r.confidence ?? 0) * 100)}%
                  {typeof r.calibratedScore === "number"
                    ? ` → ${Math.round(r.calibratedScore * 100)}%`
                    : ""}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="mt-4 grid gap-3 md:grid-cols-2">
        <ConfidenceIndicator
          label="Overall confidence"
          value={intelligence?.confidence ?? null}
        />
        <ConfidenceIndicator
          label="Victim model confidence"
          value={getVictimConfidence(intelligence?.breakdown)}
        />
      </div>
    </div>
  );
}
