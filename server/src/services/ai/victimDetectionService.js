import { confidenceFromUnit, stableHashToUnit } from "./mockSignal.js";

/**
 * Human/victim detection (mock, swappable).
 * @param {import("./types.js").ModelContext} ctx
 * @returns {Promise<import("./types.js").VictimDetectionResult>}
 */
export async function detectVictims(ctx) {
  const unit = stableHashToUnit(`${ctx.mediaUrl}|${ctx.incidentId}|victims`);
  const victimsDetected = unit > 0.52;
  const victimCount = victimsDetected ? Math.max(1, Math.round(unit * 8)) : 0;

  const injuredCount = victimsDetected ? Math.max(0, Math.round((unit - 0.4) * 4)) : 0;
  const trappedCount = victimsDetected ? (unit > 0.8 ? 1 : 0) : 0;
  const crowdDetected = victimsDetected ? unit > 0.75 : false;

  // Provide a few mock boxes for UI rendering.
  const boxes = victimsDetected
    ? Array.from({ length: Math.min(3, victimCount) }).map((_, i) => {
        const u = stableHashToUnit(`${ctx.mediaUrl}|${i}|box`);
        return {
          x: Math.round(u * 70),
          y: Math.round((1 - u) * 55),
          w: 18 + Math.round(u * 14),
          h: 22 + Math.round(u * 18),
          score: Math.round((0.55 + u * 0.4) * 100) / 100,
          label: trappedCount && i === 0 ? "trapped" : injuredCount && i === 1 ? "injured" : "person",
        };
      })
    : [];

  return {
    victimsDetected,
    confidence: confidenceFromUnit(unit, { min: 0.57, max: 0.94 }),
    victimCount: victimsDetected ? victimCount : 0,
    injuredCount: victimsDetected ? injuredCount : 0,
    trappedCount: victimsDetected ? trappedCount : 0,
    crowdDetected,
    boxes,
  };
}

