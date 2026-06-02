/**
 * Optional per-model calibration weights for ensemble / ranking (Phase 3).
 * Env: AI_ENSEMBLE_WEIGHTS as JSON e.g. {"flood":1.1,"fire":1.0}
 */

const DEFAULT_WEIGHTS = {
  flood: 1,
  fire: 1,
  earthquake: 1,
  landslide: 1,
};

function parseEnvWeights() {
  try {
    const raw = process.env.AI_ENSEMBLE_WEIGHTS;
    if (!raw) return {};
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

/**
 * Apply calibration to ranked model scores.
 * @param {Array<{ disasterType: string, confidence: number, [k:string]: any }>} ranked
 * @returns {Array<{ disasterType: string, confidence: number, calibratedScore: number, [k:string]: any }>}
 */
export function applyCalibration(ranked) {
  const envW = parseEnvWeights();
  return ranked.map((row) => {
    const w =
      Number(envW[row.disasterType]) || DEFAULT_WEIGHTS[row.disasterType] || 1;
    const calibratedScore = Math.min(0.999, (row.confidence ?? 0) * w);
    return { ...row, calibratedScore };
  });
}

/**
 * Re-rank by calibratedScore descending.
 * @param {ReturnType<typeof applyCalibration>} calibrated
 */
export function rerankByCalibration(calibrated) {
  return calibrated
    .slice()
    .sort((a, b) => b.calibratedScore - a.calibratedScore);
}
