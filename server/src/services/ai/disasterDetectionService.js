import { predictDisasterMultiModel } from "./disasterPredictor.js";

/**
 * Multi-model disaster type detection (TensorFlow.js when assets exist; safe fallback otherwise).
 * @param {import("./types.js").ModelContext} ctx
 * @returns {Promise<import("./types.js").DisasterDetectionResult>}
 */
export async function detectDisasterType(ctx) {
  const multi = await predictDisasterMultiModel(ctx);
  return {
    disasterType: multi.disasterType,
    confidence: multi.confidence,
    rankedTopK: multi.rankedTopK,
    modelVersion: multi.modelVersion,
    source: multi.source,
  };
}

