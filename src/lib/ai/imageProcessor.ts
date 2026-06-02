/**
 * Image Processor - Preprocess images for AI inference
 * Handles image loading, resizing, normalization, and tensor conversion
 */

import * as tf from "@tensorflow/tfjs";
import type { ImageFeatures } from "./severityAnalyzer";

export interface ProcessedImage {
  tensor: tf.Tensor;
  originalWidth: number;
  originalHeight: number;
  resizedWidth: number;
  resizedHeight: number;
}

export interface ImagePreprocessingOptions {
  targetSize: number;
  normalize: boolean;
  meanRgb?: [number, number, number];
  flipHorizontal?: boolean;
}

/**
 * Default preprocessing options
 */
export const DEFAULT_PREPROCESSING_OPTIONS: ImagePreprocessingOptions = {
  targetSize: 224,
  normalize: true,
  meanRgb: [123.68, 116.779, 103.939], // ImageNet mean
  flipHorizontal: false,
};

/**
 * Load an image from URL or File object
 */
export async function loadImage(
  source: string | File | Blob,
): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";

    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Failed to load image"));

    if (typeof source === "string") {
      img.src = source;
    } else {
      const reader = new FileReader();
      reader.onload = (e) => {
        img.src = e.target?.result as string;
      };
      reader.onerror = () => reject(new Error("Failed to read file"));
      reader.readAsDataURL(source);
    }
  });
}

/**
 * Convert image to tensor with preprocessing
 */
export async function imageToTensor(
  source: string | File | Blob,
  options: Partial<ImagePreprocessingOptions> = {},
): Promise<ProcessedImage> {
  const opts = { ...DEFAULT_PREPROCESSING_OPTIONS, ...options };

  const img = await loadImage(source);
  const { width, height } = img;

  // Create canvas for resizing
  const canvas = document.createElement("canvas");
  canvas.width = opts.targetSize;
  canvas.height = opts.targetSize;

  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Failed to get canvas context");

  // Draw image resized to target size
  ctx.drawImage(img, 0, 0, opts.targetSize, opts.targetSize);

  // Get image data
  const imageData = ctx.getImageData(0, 0, opts.targetSize, opts.targetSize);
  const data = imageData.data;

  // Convert to tensor and normalize
  const pixels = new Float32Array(opts.targetSize * opts.targetSize * 3);

  for (let i = 0; i < opts.targetSize * opts.targetSize; i++) {
    const j = i * 4;
    const r = data[j] / 255;
    const g = data[j + 1] / 255;
    const b = data[j + 2] / 255;

    if (opts.normalize && opts.meanRgb) {
      // Apply ImageNet normalization
      pixels[i * 3] = (r * 255 - opts.meanRgb[0]) / 255;
      pixels[i * 3 + 1] = (g * 255 - opts.meanRgb[1]) / 255;
      pixels[i * 3 + 2] = (b * 255 - opts.meanRgb[2]) / 255;
    } else {
      pixels[i * 3] = r;
      pixels[i * 3 + 1] = g;
      pixels[i * 3 + 2] = b;
    }
  }

  // Create tensor with shape [1, height, width, 3]
  const tensor = tf.tensor4d(pixels, [1, opts.targetSize, opts.targetSize, 3]);

  return {
    tensor,
    originalWidth: width,
    originalHeight: height,
    resizedWidth: opts.targetSize,
    resizedHeight: opts.targetSize,
  };
}

/**
 * Create a tensor from image data without normalization (for simpler models)
 */
export async function imageToSimpleTensor(
  source: string | File | Blob,
  targetSize: number = 224,
): Promise<ProcessedImage> {
  return imageToTensor(source, {
    targetSize,
    normalize: false,
  });
}

/**
 * Extract lightweight visual features in-browser for client-side severity scoring.
 */
export async function estimateImageFeatures(
  source: string | File | Blob,
  targetSize: number = 72,
): Promise<ImageFeatures> {
  const img = await loadImage(source);
  const canvas = document.createElement("canvas");
  canvas.width = targetSize;
  canvas.height = targetSize;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Failed to get canvas context");
  }

  ctx.drawImage(img, 0, 0, targetSize, targetSize);
  const imageData = ctx.getImageData(0, 0, targetSize, targetSize);
  const data = imageData.data;
  const totalPixels = targetSize * targetSize;

  let darkPixels = 0;
  let grayPixels = 0;
  let firePixels = 0;
  let waterPixels = 0;
  let damagePixels = 0;

  for (let i = 0; i < totalPixels; i += 1) {
    const offset = i * 4;
    const r = data[offset] / 255;
    const g = data[offset + 1] / 255;
    const b = data[offset + 2] / 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const brightness = (r + g + b) / 3;
    const saturation = max <= 0 ? 0 : (max - min) / max;
    const redDominance = Math.max(0, r - (g + b) / 2);
    const blueDominance = Math.max(0, b - (r + g) / 2);

    if (brightness < 0.22) darkPixels += 1;
    if (saturation < 0.18 && brightness > 0.25 && brightness < 0.82) grayPixels += 1;
    if (redDominance > 0.16 && brightness > 0.28 && saturation > 0.18) firePixels += 1;
    if (blueDominance > 0.08 && brightness > 0.2 && saturation > 0.1) waterPixels += 1;
    if (saturation < 0.28 && brightness < 0.6) damagePixels += 1;
  }

  return {
    darkness: darkPixels / totalPixels,
    smokePresent: grayPixels / totalPixels > 0.28,
    waterLevel: Math.round((waterPixels / totalPixels) * 100),
    fireIntensity: Math.round((firePixels / totalPixels) * 100),
    structuralDamage: Math.round((damagePixels / totalPixels) * 100),
    debrisPresent: damagePixels / totalPixels > 0.24,
  };
}

/**
 * Clean up tensor memory
 */
export function disposeTensor(tensor: tf.Tensor): void {
  tensor.dispose();
}

/**
 * Clean up multiple tensors
 */
export function disposeTensors(tensors: tf.Tensor[]): void {
  tensors.forEach((t) => t.dispose());
}

/**
 * Get image dimensions from a file
 */
export function getImageDimensions(
  file: File,
): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      resolve({ width: img.width, height: img.height });
      URL.revokeObjectURL(img.src);
    };
    img.onerror = () => reject(new Error("Failed to load image"));
    img.src = URL.createObjectURL(file);
  });
}

/**
 * Validate image file
 */
export function validateImageFile(file: File): {
  valid: boolean;
  error?: string;
} {
  const allowedTypes = [
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/webp",
    "image/gif",
  ];
  const maxSize = 50 * 1024 * 1024; // 50MB

  if (!allowedTypes.includes(file.type)) {
    return {
      valid: false,
      error: `Invalid file type. Allowed: ${allowedTypes.join(", ")}`,
    };
  }

  if (file.size > maxSize) {
    return { valid: false, error: `File too large. Maximum size: 50MB` };
  }

  return { valid: true };
}

/**
 * Compress image if needed
 */
export async function compressImage(
  file: File,
  maxWidth: number = 1920,
  maxHeight: number = 1080,
  quality: number = 0.8,
): Promise<Blob> {
  const dimensions = await getImageDimensions(file);

  if (dimensions.width <= maxWidth && dimensions.height <= maxHeight) {
    return file;
  }

  const scale = Math.min(
    maxWidth / dimensions.width,
    maxHeight / dimensions.height,
  );
  const newWidth = Math.round(dimensions.width * scale);
  const newHeight = Math.round(dimensions.height * scale);

  const img = await loadImage(file);
  const canvas = document.createElement("canvas");
  canvas.width = newWidth;
  canvas.height = newHeight;

  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Failed to get canvas context");

  ctx.drawImage(img, 0, 0, newWidth, newHeight);

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Failed to compress image"));
      },
      "image/jpeg",
      quality,
    );
  });
}
