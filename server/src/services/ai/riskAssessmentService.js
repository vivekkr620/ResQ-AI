import { confidenceFromUnit, stableHashToUnit } from "./mockSignal.js";

const HAZARDS = [
  "unsafe_zones",
  "active_fire_spread",
  "flood_escalation",
  "collapse_risk",
  "toxic_smoke",
  "aftershock_risk",
];

function scoreToRiskLevel(score) {
  if (score >= 75) return "HIGH";
  if (score >= 45) return "MEDIUM";
  return "LOW";
}

/**
 * Risk analysis (mock, swappable).
 * @param {import("./types.js").ModelContext} ctx
 * @returns {Promise<import("./types.js").RiskAssessmentResult>}
 */
export async function assessRisk(ctx) {
  const unit = stableHashToUnit(`${ctx.mediaUrl}|${ctx.incidentId}|risk`);
  const score = Math.round(15 + unit * 85);
  const hazardCount = score >= 80 ? 3 : score >= 55 ? 2 : score >= 35 ? 1 : 0;

  const hazards = Array.from({ length: hazardCount }).map((_, i) => {
    const u = stableHashToUnit(`${ctx.mediaUrl}|${i}|hazard`);
    return HAZARDS[Math.floor(u * HAZARDS.length)] ?? HAZARDS[0];
  });

  return {
    riskLevel: scoreToRiskLevel(score),
    confidence: confidenceFromUnit(unit, { min: 0.55, max: 0.92 }),
    hazards: Array.from(new Set(hazards)),
  };
}

