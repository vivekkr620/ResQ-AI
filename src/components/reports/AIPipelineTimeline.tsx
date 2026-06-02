"use client";

import { Check, Circle, Loader2 } from "lucide-react";

import {
  PIPELINE_LABELS,
  PIPELINE_STAGE_ORDER,
  stageIndex,
} from "@/lib/ai/pipelineStages";
import type { PipelineRunStage } from "@/lib/ai/types";

type Props = {
  stage: PipelineRunStage | null;
  status: "idle" | "queued" | "running" | "completed" | "failed";
  error?: string | null;
};

export default function AIPipelineTimeline({ stage, status, error }: Props) {
  const activeIdx =
    status === "failed"
      ? -1
      : stage
        ? stageIndex(stage)
        : status === "idle"
          ? -1
          : 0;

  return (
    <div className="rounded-3xl border border-white/10 bg-slate-950/55 p-5">
      <p className="text-xs uppercase tracking-[0.24em] text-slate-400">
        AI pipeline
      </p>
      <ol className="mt-4 space-y-3">
        {PIPELINE_STAGE_ORDER.map((key, idx) => {
          const done = activeIdx > idx || status === "completed";
          const current =
            stage === key ||
            (activeIdx === idx && (status === "running" || status === "queued"));
          return (
            <li
              key={key}
              className="flex items-center gap-3 text-sm text-slate-200"
            >
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border ${
                  done
                    ? "border-emerald-400/50 bg-emerald-400/15 text-emerald-200"
                    : current
                      ? "border-cyan-400/50 bg-cyan-400/15 text-cyan-200"
                      : "border-white/10 bg-white/5 text-slate-500"
                }`}
              >
                {done ? (
                  <Check className="h-4 w-4" />
                ) : current ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Circle className="h-4 w-4" />
                )}
              </span>
              <span className={done || current ? "text-white" : "text-slate-500"}>
                {PIPELINE_LABELS[key]}
              </span>
            </li>
          );
        })}
      </ol>
      {status === "failed" && error ? (
        <p className="mt-4 text-sm text-rose-300">{error}</p>
      ) : null}
    </div>
  );
}
