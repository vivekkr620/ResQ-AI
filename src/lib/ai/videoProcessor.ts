/**
 * Video Processor - Extract and analyze frames from videos
 * Handles video loading, frame extraction, and batch processing
 */

import {
  imageToTensor,
  ProcessedImage,
  DEFAULT_PREPROCESSING_OPTIONS,
} from "./imageProcessor";

export interface VideoFrame {
  index: number;
  timestamp: number;
  imageData: ImageData;
  tensor?: tf.Tensor;
}

export interface VideoAnalysisResult {
  disasterType: string;
  confidence: number;
  framesAnalyzed: number;
  frameResults: FramePrediction[];
  dominantDisaster: string;
  averageConfidence: number;
  confidenceTrend: "increasing" | "decreasing" | "stable";
}

export interface FramePrediction {
  frameIndex: number;
  timestamp: number;
  disasterType: string;
  confidence: number;
}

export interface VideoProcessingOptions {
  frameInterval: number; // Extract every N frames
  maxFrames: number; // Maximum frames to analyze
  targetSize: number;
  skipFrames: number; // Skip first N frames (usually intro)
}

/**
 * Default video processing options
 */
export const DEFAULT_VIDEO_OPTIONS: VideoProcessingOptions = {
  frameInterval: 30, // Extract every 30 frames (~1 second at 30fps)
  maxFrames: 50, // Maximum 50 frames to analyze
  targetSize: 224,
  skipFrames: 0,
};

/**
 * Load a video from URL or File
 */
export function loadVideo(source: string | File): Promise<HTMLVideoElement> {
  return new Promise((resolve, reject) => {
    const video = document.createElement("video");
    video.crossOrigin = "anonymous";
    video.muted = true;
    video.playsInline = true;

    video.onloadedmetadata = () => resolve(video);
    video.onerror = () => reject(new Error("Failed to load video"));

    if (typeof source === "string") {
      video.src = source;
    } else {
      const reader = new FileReader();
      reader.onload = (e) => {
        video.src = e.target?.result as string;
      };
      reader.onerror = () => reject(new Error("Failed to read video file"));
      reader.readAsDataURL(source);
    }
  });
}

/**
 * Extract frames from video at regular intervals
 */
export async function extractFrames(
  video: HTMLVideoElement,
  options: Partial<VideoProcessingOptions> = {},
): Promise<VideoFrame[]> {
  const opts = { ...DEFAULT_VIDEO_OPTIONS, ...options };
  const frames: VideoFrame[] = [];

  const canvas = document.createElement("canvas");
  canvas.width = opts.targetSize;
  canvas.height = opts.targetSize;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Failed to get canvas context");

  const duration = video.duration;
  const fps = 30; // Assume 30fps
  const totalFrames = Math.floor(duration * fps);

  // Calculate frame positions
  const framePositions: number[] = [];
  for (let i = opts.skipFrames; i < totalFrames; i += opts.frameInterval) {
    if (frames.length >= opts.maxFrames) break;
    framePositions.push(i);
  }

  // Extract frames
  for (let i = 0; i < framePositions.length; i++) {
    const frameNumber = framePositions[i];
    const timestamp = frameNumber / fps;

    video.currentTime = timestamp;
    await new Promise((resolve) => {
      video.onseeked = resolve;
    });

    ctx.drawImage(video, 0, 0, opts.targetSize, opts.targetSize);
    const imageData = ctx.getImageData(0, 0, opts.targetSize, opts.targetSize);

    frames.push({
      index: i,
      timestamp,
      imageData,
    });
  }

  return frames;
}

/**
 * Convert video file to frames for analysis
 */
export async function videoToFrames(
  source: string | File,
  options: Partial<VideoProcessingOptions> = {},
): Promise<VideoFrame[]> {
  const video = await loadVideo(source);
  const frames = await extractFrames(video, options);
  video.src = "";
  return frames;
}

/**
 * Analyze video by extracting and processing frames
 * Returns aggregated results from all frames
 */
export async function analyzeVideo(
  source: string | File,
  analyzeFrame: (frame: VideoFrame) => Promise<FramePrediction>,
  options: Partial<VideoProcessingOptions> = {},
): Promise<VideoAnalysisResult> {
  const opts = { ...DEFAULT_VIDEO_OPTIONS, ...options };

  // Load video and extract frames
  const video = await loadVideo(source);
  const frames = await extractFrames(video, opts);
  video.src = "";

  // Analyze each frame
  const frameResults: FramePrediction[] = [];
  for (const frame of frames) {
    try {
      const prediction = await analyzeFrame(frame);
      frameResults.push(prediction);
    } catch (error) {
      console.error(`Error analyzing frame ${frame.index}:`, error);
    }
  }

  if (frameResults.length === 0) {
    return {
      disasterType: "unknown",
      confidence: 0,
      framesAnalyzed: 0,
      frameResults: [],
      dominantDisaster: "unknown",
      averageConfidence: 0,
      confidenceTrend: "stable",
    };
  }

  // Aggregate results
  const disasterCounts = new Map<string, number[]>();
  for (const result of frameResults) {
    if (!disasterCounts.has(result.disasterType)) {
      disasterCounts.set(result.disasterType, []);
    }
    disasterCounts.get(result.disasterType)!.push(result.confidence);
  }

  // Find dominant disaster type
  let dominantDisaster = "unknown";
  let maxAvgConfidence = 0;

  disasterCounts.forEach((confidences, disasterType) => {
    const avgConfidence =
      confidences.reduce((a, b) => a + b, 0) / confidences.length;
    if (avgConfidence > maxAvgConfidence) {
      maxAvgConfidence = avgConfidence;
      dominantDisaster = disasterType;
    }
  });

  // Calculate confidence trend
  const confidences = frameResults.map((r) => r.confidence);
  const firstHalf = confidences.slice(0, Math.floor(confidences.length / 2));
  const secondHalf = confidences.slice(Math.floor(confidences.length / 2));

  const firstAvg = firstHalf.reduce((a, b) => a + b, 0) / firstHalf.length;
  const secondAvg = secondHalf.reduce((a, b) => a + b, 0) / secondHalf.length;

  let confidenceTrend: "increasing" | "decreasing" | "stable" = "stable";
  if (secondAvg - firstAvg > 5) confidenceTrend = "increasing";
  else if (firstAvg - secondAvg > 5) confidenceTrend = "decreasing";

  return {
    disasterType: dominantDisaster,
    confidence: maxAvgConfidence,
    framesAnalyzed: frameResults.length,
    frameResults,
    dominantDisaster,
    averageConfidence:
      confidences.reduce((a, b) => a + b, 0) / confidences.length,
    confidenceTrend,
  };
}

/**
 * Get video duration
 */
export function getVideoDuration(file: File): Promise<number> {
  return new Promise((resolve, reject) => {
    const video = document.createElement("video");
    video.preload = "metadata";

    video.onloadedmetadata = () => {
      resolve(video.duration);
      URL.revokeObjectURL(video.src);
    };
    video.onerror = () => reject(new Error("Failed to load video"));

    video.src = URL.createObjectURL(file);
  });
}

/**
 * Validate video file
 */
export function validateVideoFile(file: File): {
  valid: boolean;
  error?: string;
} {
  const allowedTypes = [
    "video/mp4",
    "video/webm",
    "video/ogg",
    "video/quicktime",
  ];
  const maxSize = 200 * 1024 * 1024; // 200MB

  if (!allowedTypes.includes(file.type)) {
    return {
      valid: false,
      error: `Invalid file type. Allowed: ${allowedTypes.join(", ")}`,
    };
  }

  if (file.size > maxSize) {
    return { valid: false, error: `File too large. Maximum size: 200MB` };
  }

  return { valid: true };
}

/**
 * Generate thumbnail from video
 */
export async function generateVideoThumbnail(
  source: string | File,
  timestamp: number = 0,
): Promise<string> {
  const video = await loadVideo(source);
  video.currentTime = timestamp;

  await new Promise((resolve) => {
    video.onseeked = resolve;
  });

  const canvas = document.createElement("canvas");
  canvas.width = 320;
  canvas.height = 180;

  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Failed to get canvas context");

  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  video.src = "";

  return canvas.toDataURL("image/jpeg", 0.7);
}

// Import tf for tensor operations
import * as tf from "@tensorflow/tfjs";
