import { runMultiModelPipeline } from "./multiModelPipeline.js";
import { extractVideoFramesForAnalysis, safeRmDir } from "./videoProcessor.js";

/**
 * Runs frame extraction then per-frame multi-model analysis.
 * Returns aggregated pick: highest priorityScore frame.
 *
 * @param {Object} input
 * @param {string} input.incidentId
 * @param {string} input.videoUrlOrPath
 * @param {number|null} input.latitude
 * @param {number|null} input.longitude
 * @param {(framePath:string)=>Promise<{url:string, publicId?:string|null, mimeType?:string|null}>} input.storeFrame
 */
export async function analyzeVideo({ incidentId, videoUrlOrPath, latitude, longitude, storeFrame }) {
  const { workdir, frames } = await extractVideoFramesForAnalysis({
    videoPathOrUrl: videoUrlOrPath,
  });

  try {
    const perFrame = [];
    const frameConcurrency = Math.max(
      1,
      Math.min(3, Number(process.env.AI_VIDEO_FRAME_CONCURRENCY) || 2),
    );

    let cursor = 0;
    async function worker() {
      while (cursor < frames.length) {
        const i = cursor++;
        const frame = frames[i];
        const stored = await storeFrame(frame.path);
        const intel = await runMultiModelPipeline({
          incidentId,
          mediaUrl: stored.url,
          mediaType: "frame",
          frameIndex: frame.index,
          frameTimestampMs: frame.timestampMs,
          latitude,
          longitude,
        });
        perFrame[i] = {
          frameIndex: frame.index,
          frameTimestampMs: frame.timestampMs,
          frameUrl: stored.url,
          intelligence: intel,
        };
      }
    }

    await Promise.all(
      Array.from({ length: Math.min(frameConcurrency, frames.length) }, () => worker()),
    );

    const best =
      perFrame.slice().sort((a, b) => (b.intelligence.priorityScore ?? 0) - (a.intelligence.priorityScore ?? 0))[0] ||
      null;

    return { best, perFrame };
  } finally {
    await safeRmDir(workdir);
  }
}

