/**
 * Aggregates model outputs into a single intelligence object.
 * @param {Object} input
 * @param {import("./types.js").DisasterDetectionResult} input.disaster
 * @param {import("./types.js").SeverityAnalysisResult} input.severity
 * @param {import("./types.js").VictimDetectionResult} input.victims
 * @param {import("./types.js").InfrastructureDamageResult} input.infrastructure
 * @param {import("./types.js").RiskAssessmentResult} input.risk
 * @returns {import("./types.js").AggregatedIntelligence}
 */
export function aggregateIntelligence({ disaster, severity, victims, infrastructure, risk }) {
  const reviewRequired =
    disaster.reviewRequired === true || severity.manualReviewRequired === true;
  const confidence = Math.round(
    (
      (Math.max(0, Math.min(1, disaster.confidence || 0)) * 0.72 +
        Math.max(0, Math.min(1, severity.confidence || 0)) * 0.28) *
      100
    ),
  ) / 100;

  const basePriority =
    severity.severityScore * (reviewRequired ? 0.35 : 0.58) +
    (!reviewRequired && victims.victimsDetected ? 16 : 0) +
    (!reviewRequired && risk.riskLevel === "HIGH"
      ? 16
      : !reviewRequired && risk.riskLevel === "MEDIUM"
        ? 9
        : 3);

  const priorityScore = Math.max(1, Math.min(100, Math.round(basePriority)));

  return {
    disasterType: disaster.disasterType,
    severity: severity.severity,
    confidence,
    victimsDetected: victims.victimsDetected,
    riskLevel: reviewRequired ? "LOW" : risk.riskLevel,
    recommendedAction: "pending",
    priorityScore,
    priorityScoreNormalized: Math.round((priorityScore / 100) * 1000) / 1000,
    breakdown: {
      disaster,
      severity,
      victims,
      infrastructure,
      risk,
    },
  };
}
