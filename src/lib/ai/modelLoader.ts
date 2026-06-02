/**
 * AI Model Loader - Dynamic TensorFlow.js model loading
 * Loads disaster classification models from public/models/
 */

import * as tf from "@tensorflow/tfjs";

export interface ModelInfo {
  id: string;
  name: string;
  labels: string[];
  imageSize: number;
}

export interface LoadedModel {
  model: tf.LayersModel | tf.GraphModel;
  info: ModelInfo;
  dispose: () => void;
}

// Available disaster models
export const DISASTER_MODELS: ModelInfo[] = [
  { id: "flood", name: "Flood", labels: ["Normal", "Flood"], imageSize: 224 },
  { id: "fire", name: "Fire", labels: ["Normal", "Fire"], imageSize: 224 },
  {
    id: "earthquake",
    name: "Earthquake",
    labels: ["Normal", "Earthquake"],
    imageSize: 224,
  },
  {
    id: "landslide",
    name: "Landslide",
    labels: ["Normal", "Landslide"],
    imageSize: 224,
  },
];

// Model cache
const modelCache = new Map<string, tf.LayersModel | tf.GraphModel>();
const metadataCache = new Map<
  string,
  { labels: string[]; imageSize: number }
>();

/**
 * Load metadata for a disaster model
 */
export async function loadModelMetadata(
  modelId: string,
): Promise<{ labels: string[]; imageSize: number } | null> {
  if (metadataCache.has(modelId)) {
    return metadataCache.get(modelId)!;
  }

  try {
    const response = await fetch(`/models/${modelId}/metadata.json`);
    if (!response.ok) return null;

    const json = await response.json();
    const labels = json.labels || json.wordLabels || [];
    const imageSize = json.imageSize || json.trainedSize || 224;

    const metadata = { labels, imageSize };
    metadataCache.set(modelId, metadata);
    return metadata;
  } catch (error) {
    console.error(`Failed to load metadata for ${modelId}:`, error);
    return null;
  }
}

/**
 * Load a TensorFlow.js model from public/models/
 */
export async function loadModel(
  modelId: string,
): Promise<tf.LayersModel | tf.GraphModel | null> {
  if (modelCache.has(modelId)) {
    return modelCache.get(modelId)!;
  }

  try {
    // Try loading as LayersModel first, then GraphModel
    let model: tf.LayersModel | tf.GraphModel | null = null;

    try {
      model = await tf.loadLayersModel(`/models/${modelId}/model.json`);
    } catch {
      try {
        model = await tf.loadGraphModel(`/models/${modelId}/model.json`);
      } catch (e) {
        console.error(`Failed to load model ${modelId}:`, e);
        return null;
      }
    }

    if (model) {
      modelCache.set(modelId, model);
    }

    return model;
  } catch (error) {
    console.error(`Failed to load model ${modelId}:`, error);
    return null;
  }
}

/**
 * Unload a model to free memory
 */
export function unloadModel(modelId: string): void {
  const model = modelCache.get(modelId);
  if (model) {
    if (typeof model.dispose === "function") {
      model.dispose();
    }
    modelCache.delete(modelId);
  }
}

/**
 * Unload all models
 */
export function unloadAllModels(): void {
  modelCache.forEach((model) => {
    if (typeof model.dispose === "function") {
      model.dispose();
    }
  });
  modelCache.clear();
}

/**
 * Check if a model is loaded
 */
export function isModelLoaded(modelId: string): boolean {
  return modelCache.has(modelId);
}

/**
 * Get all available model IDs
 */
export function getAvailableModels(): string[] {
  return DISASTER_MODELS.map((m) => m.id);
}

/**
 * Get model info by ID
 */
export function getModelInfo(modelId: string): ModelInfo | undefined {
  return DISASTER_MODELS.find((m) => m.id === modelId);
}
