import { SEVERITY_LEVELS } from "./types.js";
import { confidenceFromUnit, stableHashToUnit } from "./mockSignal.js";
import { analyzeDisasterSeverity } from "./severityAnalyzer.js";
import { extractVisualFeatures } from "./visualFeatureService.js";

const DEBUG_PREDICTIONS = process.env.AI_DEBUG_PREDICTIONS === "true";

function severityScoreToLabel(score) {
  if (score >= 85) return "critical";
  if (score >= 65) return "high";
  if (score >= 40) return "medium";
  return "low";
}

/**
 * Severity estimation: uses disaster-aware analyzer when classification is available.
 * @param {import("./types.js").ModelContext} ctx
 * @returns {Promise<import("./types.js").SeverityAnalysisResult>}
 */
export async function analyzeSeverity(ctx) {
  if (
    ctx.disasterType &&
    typeof ctx.disasterConfidence === "number" &&
    ctx.mediaType !== "video"
  ) {
    let visualFeatures = null;
    try {
      visualFeatures = await extractVisualFeatures(ctx.mediaUrl);
    } catch (err) {
      if (DEBUG_PREDICTIONS) {
        console.warn(
          "[AI][analyzeSeverity] visual feature extraction failed:",
          err?.message || err,
        );
      }
    }

    const out = analyzeDisasterSeverity(
      ctx.disasterType,
      ctx.disasterConfidence,
      {
        ...ctx,
        visualFeatures,
        disasterMargin:
          typeof ctx.disasterMargin === "number"
            ? ctx.disasterMargin
            : Number(ctx.disasterRankedTopK?.[0]?.margin ?? 0),
      },
    );

    if (DEBUG_PREDICTIONS) {
      console.log(
        "[AI][analyzeSeverity]",
        JSON.stringify(
          {
            disasterType: ctx.disasterType,
            disasterConfidence: ctx.disasterConfidence,
            disasterMargin:
              typeof ctx.disasterMargin === "number"
                ? ctx.disasterMargin
                : Number(ctx.disasterRankedTopK?.[0]?.margin ?? 0),
            visualFeatures,
            severity: out,
          },
          null,
          2,
        ),
      );
    }

    return {
      severity: out.severity,
      confidence: out.confidence,
      severityScore: out.severityScore,
      severityLabel: out.severityLabel,
      riskRadiusM: out.riskRadiusM,
      emergencyLevel: out.emergencyLevel,
      emergencyLevelLabel: out.emergencyLevelLabel,
      riskScore: out.riskScore,
      manualReviewRequired: out.manualReviewRequired,
      summary: out.summary,
      visualSummary: out.visualSummary,
      factors: out.factors,
      visualSignals: out.visualSignals,
    };
  }

  const unit = stableHashToUnit(`${ctx.mediaUrl}|${ctx.incidentId}|severity`);
  const baseScore = Math.round(20 + unit * 80);
  const severity = severityScoreToLabel(baseScore);

  return {
    severity,
    confidence: confidenceFromUnit(unit, { min: 0.58, max: 0.95 }),
    severityScore: baseScore,
  };
}

export { SEVERITY_LEVELS };
