import type { PipelineRunStage } from "./types";

export const PIPELINE_STAGE_ORDER: PipelineRunStage[] = [
  "queued",
  "processing_media",
  "running_models",
  "analyzing_severity",
  "generating_recommendations",
  "completed",
];

export const PIPELINE_LABELS: Record<PipelineRunStage, string> = {
  queued: "Queued",
  processing_media: "Processing media",
  running_models: "Running AI models",
  analyzing_severity: "Analyzing severity",
  generating_recommendations: "Generating recommendations",
  completed: "Complete",
  failed: "Failed",
};

export function stageIndex(stage: PipelineRunStage | null | undefined): number {
  if (!stage || stage === "failed") return -1;
  const i = PIPELINE_STAGE_ORDER.indexOf(stage);
  return i >= 0 ? i : 0;
}
