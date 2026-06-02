/**
 * Disaster Predictor - Multi-model AI inference engine
 * Runs all disaster models and selects the best prediction
 */

import * as tf from "@tensorflow/tfjs";
import {
  loadModel,
  DISASTER_MODELS,
  unloadAllModels,
  loadModelMetadata,
} from "./modelLoader";
import { imageToTensor, disposeTensor } from "./imageProcessor";
import { VideoFrame, FramePrediction } from "./videoProcessor";

export interface DisasterPrediction {
  disasterType: string;
  confidence: number;
  label: string;
  isDisaster: boolean;
  modelId: string;
  margin?: number;
  positiveIndex?: number;
}

export interface MultiModelPrediction {
  predictions: DisasterPrediction[];
  topPrediction: DisasterPrediction;
  allResults: RankedDisasterResult[];
  processingTime: number;
}

export interface RankedDisasterResult {
  disasterType: string;
  displayName: string;
  confidence: number;
  isDisaster: boolean;
  rank: number;
}

export interface SingleImageAnalysis {
  disasterType: string;
  confidence: number;
  severity: string;
  riskLevel: string;
  recommendedAction: string;
  allPredictions: RankedDisasterResult[];
  processingTime: number;
  timestamp: string;
}

// Combined result type for frontend components
export interface DisasterAnalysisResult {
  id: string;
  imageUrl: string;
  analysis: SingleImageAnalysis;
  severity: {
    severity: string;
    severityLabel: string;
    severityScore: number;
    riskRadiusM: number;
    emergencyLevel: number;
    description: string;
    factors: Array<{ name: string; impact: number; description: string }>;
  };
  recommendations: {
    summary: string;
    requiredUnits: string[];
    rescueVehicles: string[];
    medicalUrgency: string;
    evacuationPriority: string;
    responseStrategy: string;
    immediateActions: Array<{
      priority: number;
      type: string;
      description: string;
      urgency: string;
    }>;
    resourceRequirements: Array<{
      resource: string;
      quantity: number;
      priority: string;
    }>;
    timeline: Array<{ time: string; event: string; responsible: string }>;
  };
  location?: {
    latitude: number;
    longitude: number;
    accuracy: number;
  };
  timestamp: string;
}

/**
 * Run inference on a single model
 */
async function runModelInference(
  model: tf.LayersModel | tf.GraphModel,
  tensor: tf.Tensor,
): Promise<number[]> {
  const predictions = (model.predict
    ? model.predict(tensor)
    : (model as tf.GraphModel).execute(tensor)) as tf.Tensor;
  const values = await predictions.data();
  disposeTensor(predictions);
  return Array.from(values);
}

function normalizeLabel(value: string): string {
  return value.trim().toLowerCase();
}

function resolvePositiveClassIndex(modelId: string, labels: string[]): number {
  const normalizedModelId = normalizeLabel(modelId);

  const exactMatch = labels.findIndex(
    (label) => normalizeLabel(label) === normalizedModelId,
  );
  if (exactMatch >= 0) {
    return exactMatch;
  }

  const containsMatch = labels.findIndex((label) =>
    normalizeLabel(label).includes(normalizedModelId),
  );
  if (containsMatch >= 0) {
    return containsMatch;
  }

  if (labels.length === 2) {
    const negativeHints = new Set([
      "normal",
      "non-fire",
      "non fire",
      "negative",
      "background",
      "other",
      "none",
      "class 2",
    ]);
    const negativeIndex = labels.findIndex((label) =>
      negativeHints.has(normalizeLabel(label)),
    );
    if (negativeIndex >= 0) {
      return negativeIndex === 0 ? 1 : 0;
    }
    return 0;
  }

  return 0;
}

/**
 * Predict disaster type from a single model
 */
async function predictWithModel(
  modelId: string,
  tensor: tf.Tensor,
): Promise<DisasterPrediction> {
  const model = await loadModel(modelId);
  if (!model) {
    return {
      disasterType: "unknown",
      confidence: 0,
      label: "Model not available",
      isDisaster: false,
      modelId,
    };
  }

  const modelInfo = DISASTER_MODELS.find((m) => m.id === modelId);
  const metadata = await loadModelMetadata(modelId);
  const labels =
    metadata?.labels?.length
      ? metadata.labels
      : modelInfo?.labels?.length
        ? modelInfo.labels
        : ["Normal", modelId];
  const positiveIndex = resolvePositiveClassIndex(modelId, labels);

  try {
    const inputTensor = tensor.clone();
    const rawPredictions = await runModelInference(model, inputTensor);
    disposeTensor(inputTensor);

    const positiveConfidence = Math.max(
      0,
      Math.min(1, rawPredictions[positiveIndex] ?? 0),
    );
    const strongestOther = Math.max(
      0,
      ...rawPredictions
        .map((value, index) => (index === positiveIndex ? null : value))
        .filter((value): value is number => value != null),
    );
    const margin = positiveConfidence - strongestOther;
    const confidence = positiveConfidence * 100;
    const isDisaster = positiveConfidence >= 0.45 && margin >= 0.08;

    return {
      disasterType: isDisaster ? modelId : "unknown",
      confidence,
      label: labels[positiveIndex] || "Unknown",
      isDisaster,
      modelId,
      margin,
      positiveIndex,
    };
  } catch (error) {
    console.error(`Error running inference for ${modelId}:`, error);
    return {
      disasterType: "error",
      confidence: 0,
      label: "Inference error",
      isDisaster: false,
      modelId,
    };
  }
}

/**
 * Run all disaster models and compare results
 */
export async function predictDisaster(
  source: string | File | Blob | tf.Tensor,
): Promise<MultiModelPrediction> {
  const startTime = Date.now();

  const isTensorSource = source instanceof tf.Tensor;
  const tensor = isTensorSource
    ? source
    : (
        await imageToTensor(source, {
          targetSize: 224,
          normalize: false,
        })
      ).tensor;

  // Run all models in parallel
  const modelIds = DISASTER_MODELS.map((m) => m.id);
  const predictions = await Promise.all(
    modelIds.map((modelId) => predictWithModel(modelId, tensor)),
  );

  if (!isTensorSource) {
    disposeTensor(tensor);
  }

  // Filter out non-disaster predictions and sort by confidence
  const disasterPredictions = predictions.filter((p) => p.isDisaster);
  disasterPredictions.sort((a, b) => b.confidence - a.confidence);

  // Create ranked results
  const allResults: RankedDisasterResult[] = predictions
    .map((p, index) => ({
      disasterType: p.disasterType,
      displayName: getDisplayName(p.disasterType),
      confidence: p.confidence,
      isDisaster: p.isDisaster,
      rank: index + 1,
    }))
    .sort((a, b) => b.confidence - a.confidence);

  // Get top prediction
  const topPrediction = disasterPredictions[0] || {
    disasterType: "unknown",
    confidence: predictions[0]?.confidence || 0,
    label: "Unknown",
    isDisaster: false,
    modelId: "all",
  };

  const processingTime = Date.now() - startTime;

  return {
    predictions: disasterPredictions,
    topPrediction,
    allResults,
    processingTime,
  };
}

/**
 * Analyze a single video frame
 */
export async function analyzeFrame(
  frame: VideoFrame,
): Promise<FramePrediction> {
  // Create a simple tensor from the frame's image data
  const tensor = tf.tensor4d(new Float32Array(frame.imageData.data), [
    1,
    frame.imageData.height,
    frame.imageData.width,
    4,
  ]);

  // Take only RGB channels (remove alpha)
  const rgbTensor = tf.slice(tensor, [0, 0, 0, 0], [1, -1, -1, 3]);
  const resized = tf.image.resizeBilinear(rgbTensor, [224, 224]);
  const normalized = resized.div(255.0);

  disposeTensor(tensor);
  disposeTensor(rgbTensor);
  disposeTensor(resized);

  // Run prediction
  const result = await predictDisaster(normalized);

  disposeTensor(normalized);

  return {
    frameIndex: frame.index,
    timestamp: frame.timestamp,
    disasterType: result.topPrediction.disasterType,
    confidence: result.topPrediction.confidence,
  };
}

/**
 * Get display name for disaster type
 */
function getDisplayName(disasterType: string): string {
  const names: Record<string, string> = {
    flood: "Flood",
    fire: "Building Fire",
    earthquake: "Earthquake",
    landslide: "Landslide",
    unknown: "Unknown",
    error: "Error",
  };
  return names[disasterType.toLowerCase()] || disasterType;
}

/**
 * Analyze image and return complete analysis
 */
export async function analyzeImage(
  source: string | File | Blob,
): Promise<SingleImageAnalysis> {
  const startTime = Date.now();

  const prediction = await predictDisaster(source);

  // Determine severity based on confidence
  const severity = determineSeverity(prediction.topPrediction.confidence);
  const riskLevel = determineRiskLevel(prediction.topPrediction.confidence);
  const recommendedAction = getRecommendedAction(
    prediction.topPrediction.disasterType,
    severity,
  );

  return {
    disasterType: prediction.topPrediction.disasterType,
    confidence: prediction.topPrediction.confidence,
    severity,
    riskLevel,
    recommendedAction,
    allPredictions: prediction.allResults,
    processingTime: Date.now() - startTime,
    timestamp: new Date().toISOString(),
  };
}

/**
 * Determine severity level
 */
function determineSeverity(confidence: number): string {
  if (confidence < 35) return "low";
  if (confidence >= 80) return "critical";
  if (confidence >= 60) return "high";
  if (confidence >= 40) return "medium";
  return "low";
}

/**
 * Determine risk level
 */
function determineRiskLevel(confidence: number): string {
  if (confidence >= 80) return "extreme";
  if (confidence >= 60) return "high";
  if (confidence >= 40) return "moderate";
  return "low";
}

/**
 * Get recommended action based on disaster type and severity
 */
function getRecommendedAction(disasterType: string, severity: string): string {
  const actions: Record<string, Record<string, string>> = {
    flood: {
      critical:
        "Dispatch rescue boats immediately. Evacuate low-lying areas. Alert hospitals for flood victims.",
      high: "Send flood response teams. Activate emergency shelters. Monitor water levels.",
      medium:
        "Issue flood warnings. Prepare evacuation routes. Stock emergency supplies.",
      low: "Monitor weather conditions. Alert residents in flood-prone areas.",
    },
    fire: {
      critical:
        "Dispatch multiple fire trucks and firefighters. Evacuate the area. Call emergency medical services.",
      high: "Send fire brigade immediately. Establish evacuation perimeter. Alert nearby hospitals.",
      medium:
        "Dispatch fire response team. Monitor fire spread. Prepare evacuation if needed.",
      low: "Alert fire department. Monitor for changes. Keep fire extinguishers ready.",
    },
    earthquake: {
      critical:
        "Activate emergency response. Search and rescue teams. Medical teams on standby. Check infrastructure.",
      high: "Dispatch search and rescue. Assess building damage. Medical teams on standby.",
      medium:
        "Check for aftershocks. Inspect buildings. First aid teams ready.",
      low: "Monitor for aftershocks. Check for minor damage. Stay alert.",
    },
    landslide: {
      critical:
        "Deploy search and rescue teams immediately. Evacuate downhill communities. Monitor slope movement.",
      high: "Assess hillside stability. Isolate affected areas and stage medical response.",
      medium:
        "Restrict access to unstable slopes. Prepare evacuation routes and emergency crews.",
      low: "Monitor slope conditions. Alert nearby residents of potential landslide risk.",
    },
    cyclone: {
      critical:
        "Full emergency response. Mass evacuation. All rescue teams deployed. Medical facilities on alert.",
      high: "Issue evacuation orders. Deploy emergency teams. Secure infrastructure. Alert hospitals.",
      medium:
        "Prepare evacuation centers. Monitor storm track. Emergency teams on standby.",
      low: "Issue weather warnings. Secure loose items. Monitor updates.",
    },
    tsunami: {
      critical:
        "Mass evacuation. Search and rescue. Medical teams. Assess coastal damage.",
      high: "Evacuate coastal areas. Deploy rescue teams. Medical facilities on alert.",
      medium: "Issue tsunami warnings. Prepare evacuation. Monitor sea levels.",
      low: "Alert coastal residents. Monitor tsunami warnings. Stay away from beaches.",
    },
    unknown: {
      default: "Continue normal operations. Monitor for any changes.",
    },
  };

  const disasterActions = actions[disasterType.toLowerCase()] || actions.unknown;
  return (
    disasterActions[severity] || disasterActions.default || "Monitor situation."
  );
}

/**
 * Clean up all models
 */
export function cleanup(): void {
  unloadAllModels();
}
