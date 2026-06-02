import { confidenceFromUnit, stableHashToUnit } from "./mockSignal.js";

const SIGNALS = [
  "collapsed_roads",
  "building_damage",
  "debris",
  "blocked_routes",
  "downed_power_lines",
  "bridge_instability",
];

/**
 * Infrastructure damage signals (mock, swappable).
 * @param {import("./types.js").ModelContext} ctx
 * @returns {Promise<import("./types.js").InfrastructureDamageResult>}
 */
export async function analyzeInfrastructureDamage(ctx) {
  const unit = stableHashToUnit(`${ctx.mediaUrl}|${ctx.incidentId}|infra`);
  const count = unit > 0.75 ? 3 : unit > 0.5 ? 2 : unit > 0.25 ? 1 : 0;

  const signals = Array.from({ length: count }).map((_, i) => {
    const u = stableHashToUnit(`${ctx.mediaUrl}|${i}|infraSignal`);
    return SIGNALS[Math.floor(u * SIGNALS.length)] ?? SIGNALS[0];
  });

  return {
    signals: Array.from(new Set(signals)),
    confidence: confidenceFromUnit(unit, { min: 0.56, max: 0.93 }),
  };
}

