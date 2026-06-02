/**
 * AI Disaster Intelligence Library
 * Complete AI-powered disaster analysis pipeline
 */

// Model Loader
export {
  loadModel,
  loadModelMetadata,
  unloadModel,
  unloadAllModels,
  isModelLoaded,
  getAvailableModels,
  getModelInfo,
  DISASTER_MODELS,
  type LoadedModel,
  type ModelInfo,
} from "./modelLoader";

// Image Processor
export {
  loadImage,
  imageToTensor,
  imageToSimpleTensor,
  disposeTensor,
  disposeTensors,
  getImageDimensions,
  validateImageFile,
  compressImage,
  DEFAULT_PREPROCESSING_OPTIONS,
  type ProcessedImage,
  type ImagePreprocessingOptions,
} from "./imageProcessor";

// Video Processor
export {
  loadVideo,
  extractFrames,
  videoToFrames,
  analyzeVideo,
  getVideoDuration,
  validateVideoFile,
  generateVideoThumbnail,
  DEFAULT_VIDEO_OPTIONS,
  type VideoFrame,
  type VideoAnalysisResult,
  type FramePrediction,
  type VideoProcessingOptions,
} from "./videoProcessor";

// Disaster Predictor
export {
  predictDisaster,
  analyzeImage,
  analyzeFrame,
  cleanup,
  DISASTER_MODELS,
  type DisasterPrediction,
  type MultiModelPrediction,
  type RankedDisasterResult,
  type SingleImageAnalysis,
} from "./disasterPredictor";

// Severity Analyzer
export {
  analyzeSeverity,
  getSeverityColor,
  getSeverityBadgeClass,
  type SeverityResult,
  type SeverityFactor,
  type ImageFeatures,
} from "./severityAnalyzer";

// Emergency Recommendation
export {
  generateRecommendations,
  getDisasterIcon,
  getDisasterColor,
  type EmergencyRecommendation,
  type Action,
  type ResourceRequirement,
  type TimelineEvent,
  type LocationInfo,
} from "./emergencyRecommendation";
