import { stableHashToUnit } from "./mockSignal.js";
import { listRegisteredDisasterModelIds, readModelMetadata, loadTfModel } from "./modelLoader.js";
import { prepareImageTensorForInference } from "./imageProcessor.js";
import { applyCalibration, rerankByCalibration } from "./ensembleCalibration.js";
import { extractVisualFeatures } from "./visualFeatureService.js";

const MODEL_VERSION = process.env.AI_DISASTER_MODEL_VERSION || "tm-multi-v1";
const MIN_DISASTER_CONFIDENCE = Number(process.env.AI_MIN_DISASTER_CONFIDENCE || 0.45);
const MIN_DISASTER_MARGIN = Number(process.env.AI_MIN_DISASTER_MARGIN || 0.08);
const DEBUG_PREDICTIONS = process.env.AI_DEBUG_PREDICTIONS === "true";

function parsePositiveIndexOverrides() {
  try {
    const raw = process.env.AI_MODEL_POSITIVE_CLASS_INDEXES;
    if (!raw) return {};
    const json = JSON.parse(raw);
    return json && typeof json === "object" ? json : {};
  } catch {
    return {};
  }
}

const POSITIVE_INDEX_OVERRIDES = parsePositiveIndexOverrides();

/**
 * Softmax over logits array.
 * @param {number[]} logits
 */
function softmax(logits) {
  const max = Math.max(...logits);
  const exps = logits.map((z) => Math.exp(z - max));
  const s = exps.reduce((a, b) => a + b, 0);
  return exps.map((e) => e / s);
}

/**
 * Extract prediction vector from TF model output.
 * @param {any} out
 * @returns {Float32Array|number[]}
 */
function flattenPrediction(out) {
  const data = out?.dataSync ? out.dataSync() : null;
  if (data) return data;
  if (Array.isArray(out)) return flattenPrediction(out[0]);
  return new Float32Array([0.5, 0.5]);
}

function normalizeLabel(value) {
  return String(value || "")
    .trim()
    .toLowerCase();
}

function resolvePositiveClassIndex(modelId, meta) {
  const labels = Array.isArray(meta?.labels) ? meta.labels : [];
  const normalizedModelId = normalizeLabel(modelId);

  const override = POSITIVE_INDEX_OVERRIDES[modelId];
  if (Number.isInteger(override) && override >= 0 && override < labels.length) {
    return Number(override);
  }

  if (
    Number.isInteger(meta?.positiveLabelIndex) &&
    meta.positiveLabelIndex >= 0 &&
    meta.positiveLabelIndex < labels.length
  ) {
    return meta.positiveLabelIndex;
  }

  const positiveLabelHint = normalizeLabel(meta?.positiveLabel);
  if (positiveLabelHint) {
    const hintedIndex = labels.findIndex(
      (label) => normalizeLabel(label) === positiveLabelHint,
    );
    if (hintedIndex >= 0) {
      return hintedIndex;
    }
  }

  const labelMatchIndex = labels.findIndex((label) => {
    const normalizedLabel = normalizeLabel(label);
    return (
      normalizedLabel === normalizedModelId ||
      normalizedLabel.includes(normalizedModelId) ||
      normalizedModelId.includes(normalizedLabel)
    );
  });
  if (labelMatchIndex >= 0) {
    return labelMatchIndex;
  }

  if (labels.length === 2) {
    const negativeHints = new Set([
      "non-fire",
      "non fire",
      "not fire",
      "negative",
      "no",
      "none",
      "other",
      "normal",
      "background",
      "safe",
      "clear",
      "unknown",
    ]);
    const negativeIndex = labels.findIndex((label) => negativeHints.has(normalizeLabel(label)));
    if (negativeIndex >= 0) {
      return negativeIndex === 0 ? 1 : 0;
    }

    // Teachable Machine binary exports for one-vs-rest models commonly place the
    // target class first. Keep this configurable through env/metadata above.
    return 0;
  }

  return -1;
}

function clamp01(value) {
  return Math.max(0, Math.min(1, value));
}

function visualAlignmentForModel(modelId, visual) {
  if (!visual) return 0.5;

  switch (modelId) {
    case "fire":
    case "wildfire":
      return clamp01(
        visual.fireCoverage * 0.5 +
          visual.redDominance * 0.22 +
          visual.smokeCoverage * 0.18 +
          visual.darkness * 0.1,
      );
    case "flood":
      return clamp01(
        visual.waterCoverage * 0.52 +
          visual.blueDominance * 0.22 +
          visual.highlightCoverage * 0.16 +
          (1 - visual.fireCoverage) * 0.1,
      );
    case "earthquake":
      return clamp01(
        visual.debrisScore * 0.42 +
          visual.texture * 0.22 +
          visual.grayness * 0.2 +
          visual.contrast * 0.16,
      );
    case "landslide":
      return clamp01(
        visual.debrisScore * 0.38 +
          visual.texture * 0.24 +
          visual.grayness * 0.18 +
          visual.darkness * 0.12 +
          (1 - visual.waterCoverage) * 0.08,
      );
    default:
      return 0.5;
  }
}

/**
 * Run one Teachable Machine / TFJS model for a disaster type folder.
 * @param {string} modelId
 * @param {import("@tensorflow/tfjs").Tensor} inputTensor
 * @returns {Promise<{ modelId: string, confidence: number, negativeConfidence?: number, margin?: number, label?: string, positiveLabel?: string, positiveIndex?: number, source: string }>}
 */
async function runOneModel(modelId, inputTensor) {
  if (!inputTensor) {
    const unit = stableHashToUnit(`${modelId}|no_tensor`);
    return {
      modelId,
      confidence: 0.25 + unit * 0.55,
      source: "fallback_no_tensor",
    };
  }

  const meta = await readModelMetadata(modelId);
  const model = await loadTfModel(modelId);

  if (!model) {
    const unit = stableHashToUnit(`${modelId}|fallback`);
    return {
      modelId,
      confidence: 0.35 + unit * 0.4,
      source: "fallback_hash",
    };
  }

  let outTensor;
  try {
    outTensor = model.predict ? model.predict(inputTensor) : model.execute(inputTensor);
    const vec = flattenPrediction(outTensor);
    const arr = Array.from(vec);
    let probs = arr;
    if (arr.length > 1) {
      const sum = arr.reduce((a, b) => a + Math.abs(b), 0);
      if (sum > 1.5 || arr.some((x) => x < 0)) {
        probs = softmax(arr.map(Number));
      } else {
        probs = arr.map(Number);
      }
    }

    let bestIdx = 0;
    let bestP = probs[0] ?? 0;
    for (let i = 1; i < probs.length; i++) {
      if ((probs[i] ?? 0) > bestP) {
        bestP = probs[i];
        bestIdx = i;
      }
    }

    const labels = meta?.labels || [];
    const label = labels[bestIdx] ? String(labels[bestIdx]) : undefined;

    let confidence = Math.min(0.999, Math.max(0.01, bestP));
    let negativeConfidence = null;
    let margin = null;
    const positiveIndex = resolvePositiveClassIndex(modelId, meta);
    const positiveLabel =
      positiveIndex >= 0 && labels[positiveIndex] ? String(labels[positiveIndex]) : undefined;

    if (positiveIndex >= 0 && probs[positiveIndex] != null) {
      confidence = Math.min(0.999, Math.max(0.001, Number(probs[positiveIndex])));
      if (labels.length === 2) {
        const oppositeIndex = positiveIndex === 0 ? 1 : 0;
        negativeConfidence = Math.min(
          0.999,
          Math.max(0.001, Number(probs[oppositeIndex] ?? 1 - confidence)),
        );
        margin = Math.max(-0.999, Math.min(0.999, confidence - negativeConfidence));
      } else {
        const strongestOther = Math.max(
          0,
          ...probs
            .map((value, index) => (index === positiveIndex ? null : Number(value)))
            .filter((value) => value != null),
        );
        negativeConfidence = strongestOther;
        margin = Math.max(-0.999, Math.min(0.999, confidence - strongestOther));
      }
    }

    if (margin == null) {
      const runnerUp = probs
        .map(Number)
        .filter((_, index) => index !== bestIdx)
        .sort((left, right) => right - left)[0] ?? 0;
      margin = Math.max(-0.999, Math.min(0.999, confidence - runnerUp));
    }

    if (outTensor?.dispose) outTensor.dispose();

    return {
      modelId,
      confidence,
      negativeConfidence: negativeConfidence ?? undefined,
      margin,
      label,
      positiveLabel,
      positiveIndex: positiveIndex >= 0 ? positiveIndex : undefined,
      source: "tfjs",
    };
  } catch (err) {
    if (outTensor?.dispose) outTensor.dispose();
    console.warn(`[disasterPredictor] Inference failed for ${modelId}:`, err?.message || err);
    const unit = stableHashToUnit(`${modelId}|error`);
    return {
      modelId,
      confidence: 0.3 + unit * 0.35,
      source: "fallback_error",
    };
  }
}

/**
 * Bounded parallel execution.
 * @template T
 * @param {T[]} items
 * @param {number} concurrency
 * @param {(item: T) => Promise<any>} fn
 */
async function mapPool(items, concurrency, fn) {
  const results = [];
  let idx = 0;
  async function worker() {
    while (idx < items.length) {
      const i = idx++;
      results[i] = await fn(items[i]);
    }
  }
  const workers = Array.from({ length: Math.min(concurrency, items.length) }, () => worker());
  await Promise.all(workers);
  return results;
}

/**
 * Multi-model disaster classification: run all registered models, rank by confidence.
 * @param {import("./types.js").ModelContext} ctx
 * @returns {Promise<import("./types.js").DisasterMultiPrediction>}
 */
export async function predictDisasterMultiModel(ctx) {
  const modelIds = listRegisteredDisasterModelIds();
  let imageSize = Number(process.env.AI_MODEL_INPUT_SIZE) || 224;
  for (const id of modelIds) {
    const m = await readModelMetadata(id);
    if (m?.imageSize) {
      imageSize = m.imageSize;
      break;
    }
  }

  let inputBundle = null;
  let visualFeatures = null;
  try {
    inputBundle = await prepareImageTensorForInference(ctx.mediaUrl, imageSize);
  } catch (err) {
    console.warn("[disasterPredictor] Image prepare failed, using hash fallback:", err?.message || err);
  }
  try {
    visualFeatures = await extractVisualFeatures(ctx.mediaUrl);
  } catch (err) {
    if (DEBUG_PREDICTIONS) {
      console.warn("[AI][predictDisasterMultiModel] visual feature extraction failed:", err?.message || err);
    }
  }

  const concurrency = Math.max(
    1,
    Math.min(4, Number(process.env.AI_MODEL_PARALLELISM) || 2),
  );

  let perModel;
  if (inputBundle?.tensor) {
    const tensor = inputBundle.tensor;
    perModel = await mapPool(modelIds, concurrency, (id) => runOneModel(id, tensor));
    inputBundle.dispose();
  } else {
    perModel = modelIds.map((id) => {
      const unit = stableHashToUnit(`${ctx.mediaUrl}|${ctx.incidentId}|${id}`);
      return {
        modelId: id,
        confidence: 0.25 + unit * 0.55,
        source: "fallback_no_image",
      };
    });
  }

  const forCalib = perModel.map((r) => ({
    disasterType: r.modelId,
    confidence: r.confidence,
    margin: r.margin,
    positiveLabel: r.positiveLabel,
    positiveIndex: r.positiveIndex,
    label: r.label,
    source: r.source,
    modelId: r.modelId,
    visualAlignment: visualAlignmentForModel(r.modelId, visualFeatures),
  }));
  const calibrated = applyCalibration(forCalib).map((row) => {
    const visualAlignment = clamp01(Number(row.visualAlignment) || 0);
    const calibratedScore = Math.min(
      0.999,
      Math.max(0.001, row.calibratedScore * (0.2 + visualAlignment * 0.8)),
    );
    return {
      ...row,
      visualAlignment,
      calibratedScore,
    };
  });
  const rankedCal = rerankByCalibration(calibrated);

  const winner = rankedCal[0];
  const winnerConfidence = Math.min(
    0.999,
    Math.max(0.01, winner?.calibratedScore ?? winner?.confidence ?? 0.5),
  );
  const winnerMargin = Math.max(-0.999, Math.min(0.999, Number(winner?.margin ?? 0)));

  const anyTf = perModel.some((p) => p.source === "tfjs");
  const reviewRequired =
    !anyTf ||
    winnerConfidence < MIN_DISASTER_CONFIDENCE ||
    winnerMargin < MIN_DISASTER_MARGIN;
  const disasterType = reviewRequired
    ? "unknown"
    : winner?.modelId || winner?.disasterType || "unknown";
  const confidence = winnerConfidence;
  const source = anyTf ? "tfjs_multi" : "fallback_multi";

  if (DEBUG_PREDICTIONS) {
    console.log(
      "[AI][predictDisasterMultiModel]",
      JSON.stringify(
        {
          mediaUrl: ctx.mediaUrl,
          anyTf,
          winner: winner
            ? {
                modelId: winner.modelId || winner.disasterType,
                confidence: winner.confidence,
                calibratedScore: winner.calibratedScore,
                margin: winner.margin,
                visualAlignment: winner.visualAlignment,
                positiveLabel: winner.positiveLabel,
                label: winner.label,
                source: winner.source,
              }
            : null,
          reviewRequired,
          ranked: rankedCal.map((entry) => ({
            modelId: entry.modelId || entry.disasterType,
            confidence: entry.confidence,
            calibratedScore: entry.calibratedScore,
            margin: entry.margin,
            visualAlignment: entry.visualAlignment,
            positiveLabel: entry.positiveLabel,
            label: entry.label,
            source: entry.source,
          })),
        },
        null,
        2,
      ),
    );
  }

  return {
    disasterType,
    confidence,
    rankedTopK: rankedCal.slice(0, 6).map((r) => ({
      disasterType: r.modelId || r.disasterType,
      confidence: r.confidence,
      calibratedScore: r.calibratedScore,
      margin: r.margin,
      visualAlignment: r.visualAlignment,
      positiveLabel: r.positiveLabel,
      positiveIndex: r.positiveIndex,
      label: r.label,
      source: r.source,
    })),
    modelVersion: MODEL_VERSION,
    source,
    reviewRequired,
  };
}
