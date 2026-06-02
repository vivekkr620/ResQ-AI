import sharp from "sharp";
import { loadImageBuffer } from "./imageProcessor.js";

function clamp01(value) {
  return Math.max(0, Math.min(1, value));
}

/**
 * Extract lightweight visual signals from an image for severity estimation.
 * All metrics are normalized to 0..1.
 *
 * @param {string} mediaUrl
 * @param {{ size?: number }} [options]
 */
export async function extractVisualFeatures(mediaUrl, options = {}) {
  const size = Math.max(32, Number(options.size) || 72);
  const buffer = await loadImageBuffer(mediaUrl);
  const { data, info } = await sharp(buffer)
    .rotate()
    .resize(size, size, { fit: "cover" })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  if (info.channels !== 3) {
    throw new Error(`Expected RGB image for feature extraction, got ${info.channels} channels`);
  }

  const totalPixels = size * size;
  let brightnessSum = 0;
  let luminanceSum = 0;
  let luminanceSqSum = 0;
  let saturationSum = 0;
  let redDominanceSum = 0;
  let blueDominanceSum = 0;
  let graynessSum = 0;
  let firePixels = 0;
  let waterPixels = 0;
  let smokePixels = 0;
  let darkPixels = 0;
  let brightPixels = 0;
  let edgeDeltaSum = 0;
  let edgeComparisons = 0;
  const previousRowLuma = new Float32Array(size);

  for (let y = 0; y < size; y += 1) {
    let lastLuma = 0;

    for (let x = 0; x < size; x += 1) {
      const offset = (y * size + x) * 3;
      const r = data[offset] / 255;
      const g = data[offset + 1] / 255;
      const b = data[offset + 2] / 255;
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const brightness = (r + g + b) / 3;
      const saturation = max <= 0 ? 0 : (max - min) / max;
      const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      const redDominance = clamp01(r - (g + b) / 2);
      const blueDominance = clamp01(b - (r + g) / 2);
      const grayness = clamp01(1 - saturation);

      brightnessSum += brightness;
      saturationSum += saturation;
      luminanceSum += luminance;
      luminanceSqSum += luminance * luminance;
      redDominanceSum += redDominance;
      blueDominanceSum += blueDominance;
      graynessSum += grayness;

      if (brightness < 0.22) darkPixels += 1;
      if (brightness > 0.78) brightPixels += 1;
      if (redDominance > 0.16 && brightness > 0.28 && saturation > 0.18) firePixels += 1;
      if (blueDominance > 0.08 && brightness > 0.2 && saturation > 0.1) waterPixels += 1;
      if (grayness > 0.72 && brightness > 0.25 && brightness < 0.82) smokePixels += 1;

      if (x > 0) {
        edgeDeltaSum += Math.abs(luminance - lastLuma);
        edgeComparisons += 1;
      }
      if (y > 0) {
        edgeDeltaSum += Math.abs(luminance - previousRowLuma[x]);
        edgeComparisons += 1;
      }

      lastLuma = luminance;
      previousRowLuma[x] = luminance;
    }
  }

  const meanBrightness = brightnessSum / totalPixels;
  const meanSaturation = saturationSum / totalPixels;
  const meanRedDominance = redDominanceSum / totalPixels;
  const meanBlueDominance = blueDominanceSum / totalPixels;
  const meanGrayness = graynessSum / totalPixels;
  const meanLuminance = luminanceSum / totalPixels;
  const luminanceVariance = Math.max(0, luminanceSqSum / totalPixels - meanLuminance ** 2);
  const contrast = clamp01(Math.sqrt(luminanceVariance) / 0.35);
  const texture = clamp01((edgeComparisons ? edgeDeltaSum / edgeComparisons : 0) / 0.2);
  const fireCoverage = clamp01(firePixels / totalPixels);
  const waterCoverage = clamp01(waterPixels / totalPixels);
  const smokeCoverage = clamp01(smokePixels / totalPixels);
  const darkness = clamp01(darkPixels / totalPixels);
  const highlightCoverage = clamp01(brightPixels / totalPixels);
  const debrisScore = clamp01(meanGrayness * 0.45 + texture * 0.4 + contrast * 0.15);

  return {
    brightness: meanBrightness,
    darkness,
    contrast,
    texture,
    saturation: meanSaturation,
    grayness: meanGrayness,
    redDominance: meanRedDominance,
    blueDominance: meanBlueDominance,
    fireCoverage,
    waterCoverage,
    smokeCoverage,
    debrisScore,
    highlightCoverage,
    pixelCount: totalPixels,
  };
}
