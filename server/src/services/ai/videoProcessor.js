import { extractFrames, safeRmDir } from "./videoFrameAnalysisService.js";

const DEFAULT_EVERY_SEC = Number(process.env.AI_VIDEO_FRAME_EVERY_SEC) || 2;
const DEFAULT_MAX_FRAMES = Math.min(
  60,
  Math.max(4, Number(process.env.AI_VIDEO_MAX_FRAMES) || 24),
);

/**
 * Bounded video frame extraction for AI pipeline.
 * @param {Object} input
 * @param {string} input.videoPathOrUrl
 * @param {number} [input.everySeconds]
 * @param {number} [input.maxFrames]
 */
export async function extractVideoFramesForAnalysis(input) {
  const everySeconds = input.everySeconds ?? DEFAULT_EVERY_SEC;
  const maxFrames = input.maxFrames ?? DEFAULT_MAX_FRAMES;
  return extractFrames({
    videoPathOrUrl: input.videoPathOrUrl,
    everySeconds,
    maxFrames,
  });
}

export { safeRmDir };
