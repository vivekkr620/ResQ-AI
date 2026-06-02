import { detectDisasterType } from "./disasterDetectionService.js";
import { analyzeSeverity } from "./severityAnalysisService.js";
import { detectVictims } from "./victimDetectionService.js";
import { analyzeInfrastructureDamage } from "./infrastructureDamageService.js";
import { assessRisk } from "./riskAssessmentService.js";
import { aggregateIntelligence } from "./aiAggregationService.js";
import { attachRescueRecommendation } from "./rescueRecommendationService.js";
import { buildStructuredRecommendation } from "./emergencyRecommendation.js";

/**
 * Runs the multi-model pipeline for a single media input.
 * This is the central swap-point for future YOLO/TensorFlow/PyTorch adapters.
 *
 * @param {import("./types.js").ModelContext} ctx
 * @returns {Promise<import("./types.js").AggregatedIntelligence>}
 */
export async function runMultiModelPipeline(ctx) {
  const disaster = await detectDisasterType(ctx);

  const enrichedCtx = {
    ...ctx,
    disasterType: disaster.disasterType,
    disasterConfidence: disaster.confidence,
    disasterSource: disaster.source,
    disasterRankedTopK: disaster.rankedTopK,
    disasterReviewRequired: disaster.reviewRequired,
    disasterMargin: Number(disaster.rankedTopK?.[0]?.margin ?? 0),
  };

  const [severity, victims, infrastructure, risk] = await Promise.all([
    analyzeSeverity(enrichedCtx),
    detectVictims(enrichedCtx),
    analyzeInfrastructureDamage(enrichedCtx),
    assessRisk(enrichedCtx),
  ]);

  const aggregated = aggregateIntelligence({
    disaster,
    severity,
    victims,
    infrastructure,
    risk,
  });

  let out = attachRescueRecommendation(aggregated);
  const structured = buildStructuredRecommendation({
    disasterType: out.disasterType,
    severity: out.severity,
    riskLevel: out.riskLevel,
    victimsDetected: out.victimsDetected,
    severityLabel: severity.severityLabel,
    emergencyLevel: severity.emergencyLevel,
    riskRadiusM: severity.riskRadiusM,
  });

  out = {
    ...out,
    recommendedAction: `${structured.summary}\n${structured.responseStrategy}`,
    breakdown: {
      ...out.breakdown,
      recommendation: structured,
    },
  };

  return out;
}
