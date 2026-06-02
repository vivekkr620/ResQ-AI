import fs from "fs/promises";
import path from "path";
import { getModelsRoot, DISASTER_MODEL_IDS } from "./paths.js";

/** @type {Map<string, Promise<any|null>>} */
const graphModelCache = new Map();

/**
 * Read Teachable Machine metadata.json if present.
 * @param {string} modelId
 * @returns {Promise<{labels: string[], imageSize?: number, positiveLabelIndex?: number|null, positiveLabel?: string|null, userMetadata?: Record<string, unknown>}|null>}
 */
export async function readModelMetadata(modelId) {
  const dir = path.join(getModelsRoot(), modelId);
  const metaPath = path.join(dir, "metadata.json");
  try {
    const raw = await fs.readFile(metaPath, "utf8");
    const json = JSON.parse(raw);
    const labels = Array.isArray(json.labels)
      ? json.labels
      : Array.isArray(json.wordLabels)
        ? json.wordLabels
        : [];
    const imageSize =
      json.imageSize || json.trainedSize || json.imageWidth || 224;
    const userMetadata =
      json.userMetadata && typeof json.userMetadata === "object"
        ? json.userMetadata
        : {};
    const positiveLabelIndexRaw =
      json.positiveLabelIndex ?? userMetadata.positiveLabelIndex;
    const positiveLabelRaw = json.positiveLabel ?? userMetadata.positiveLabel;
    const positiveLabelIndex = Number.isInteger(positiveLabelIndexRaw)
      ? Number(positiveLabelIndexRaw)
      : null;
    const positiveLabel =
      typeof positiveLabelRaw === "string" && positiveLabelRaw.trim()
        ? positiveLabelRaw.trim()
        : null;
    return {
      labels,
      imageSize: Number(imageSize) || 224,
      positiveLabelIndex,
      positiveLabel,
      userMetadata,
    };
  } catch {
    return null;
  }
}

/**
 * @param {string} modelId
 * @returns {Promise<boolean>}
 */
export async function modelArtifactsExist(modelId) {
  const dir = path.join(getModelsRoot(), modelId);
  try {
    await fs.access(path.join(dir, "model.json"));
    return true;
  } catch {
    return false;
  }
}

/**
 * Read a TFJS layers-model export directly from disk.
 * This avoids relying on `file://` fetch support, which plain `@tensorflow/tfjs`
 * does not provide in Node.
 *
 * @param {string} modelId
 * @returns {Promise<import("@tensorflow/tfjs").io.ModelArtifacts>}
 */
async function readLayersModelArtifacts(modelId) {
  const dir = path.join(getModelsRoot(), modelId);
  const modelPath = path.join(dir, "model.json");
  const raw = await fs.readFile(modelPath, "utf8");
  const json = JSON.parse(raw);

  const weightsManifest = Array.isArray(json.weightsManifest)
    ? json.weightsManifest
    : [];
  const weightSpecs = weightsManifest.flatMap((group) =>
    Array.isArray(group.weights) ? group.weights : [],
  );
  const weightBuffers = [];

  for (const group of weightsManifest) {
    for (const relPath of group.paths || []) {
      const shardPath = path.join(dir, relPath);
      weightBuffers.push(await fs.readFile(shardPath));
    }
  }

  const weightDataBuffer =
    weightBuffers.length > 0 ? Buffer.concat(weightBuffers) : Buffer.alloc(0);
  const weightData = weightDataBuffer.buffer.slice(
    weightDataBuffer.byteOffset,
    weightDataBuffer.byteOffset + weightDataBuffer.byteLength,
  );

  return {
    modelTopology: json.modelTopology,
    format: json.format || "layers-model",
    generatedBy: json.generatedBy || json.keras_version || "tfjs-layers",
    convertedBy: json.convertedBy || null,
    weightsManifest,
    weightSpecs,
    weightData,
  };
}

/**
 * Lazy-load TFJS graph/layers model from disk (file://).
 * @param {string} modelId
 * @returns {Promise<any|null>}
 */
export async function loadTfModel(modelId) {
  if (graphModelCache.has(modelId)) {
    return graphModelCache.get(modelId);
  }

  const p = (async () => {
    const exists = await modelArtifactsExist(modelId);
    if (!exists) return null;

    try {
      const tf = await import("@tensorflow/tfjs");
      try {
        const artifacts = await readLayersModelArtifacts(modelId);
        return await tf.loadLayersModel({
          load: async () => artifacts,
        });
      } catch (layersErr) {
        console.warn(
          `[modelLoader] Failed to load layers model "${modelId}":`,
          layersErr?.message || layersErr,
        );
        return null;
      }
    } catch (err) {
      console.warn(`[modelLoader] Failed to load TF model "${modelId}":`, err?.message || err);
      return null;
    }
  })();

  graphModelCache.set(modelId, p);
  return p;
}

/**
 * Dispose cached model for a disaster id (memory hygiene).
 * @param {string} modelId
 */
export async function unloadModel(modelId) {
  const entry = graphModelCache.get(modelId);
  graphModelCache.delete(modelId);
  if (!entry) return;
  const m = await entry;
  if (m && typeof m.dispose === "function") {
    try {
      m.dispose();
    } catch {
      // ignore
    }
  }
}

export function listRegisteredDisasterModelIds() {
  return [...DISASTER_MODEL_IDS];
}
