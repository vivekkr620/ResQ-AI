/**
 * Shared types for AI disaster intelligence (frontend + API payloads).
 */

export type PipelineRunStage =
  | "queued"
  | "processing_media"
  | "running_models"
  | "analyzing_severity"
  | "generating_recommendations"
  | "completed"
  | "failed";

export type RankedPrediction = {
  disasterType: string;
  confidence: number;
  calibratedScore?: number;
  label?: string;
  source?: string;
};

export type IntelligencePayload = {
  disasterType?: string;
  severity?: string;
  confidence?: number;
  victimsDetected?: boolean;
  riskLevel?: string;
  recommendedAction?: string;
  priorityScore?: number;
  priorityScoreNormalized?: number;
  breakdown?: {
    disaster?: {
      disasterType?: string;
      confidence?: number;
      rankedTopK?: RankedPrediction[];
      modelVersion?: string;
      source?: string;
    };
    severity?: {
      severity?: string;
      severityLabel?: string;
      confidence?: number;
      severityScore?: number;
      riskRadiusM?: number;
      emergencyLevel?: number;
    };
    recommendation?: {
      summary?: string;
      requiredUnits?: string[];
      rescueVehicles?: string[];
      medicalUrgency?: string;
      evacuationPriority?: string;
      responseStrategy?: string;
    };
    victims?: unknown;
    infrastructure?: unknown;
    risk?: unknown;
  };
};
