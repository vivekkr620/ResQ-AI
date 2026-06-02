import fs from "fs/promises";
import fsSync from "fs";
import os from "os";
import path from "path";
import crypto from "crypto";
import axios from "axios";
import ffmpeg from "fluent-ffmpeg";
import ffmpegPath from "ffmpeg-static";
import { isMediaUrlAllowed } from "./imageProcessor.js";

if (ffmpegPath) {
  ffmpeg.setFfmpegPath(ffmpegPath);
}

function makeTempDir(prefix) {
  const id = crypto.randomBytes(8).toString("hex");
  return path.join(os.tmpdir(), `${prefix}-${id}`);
}

async function downloadToFile(url, outPath) {
  const response = await axios.get(url, { responseType: "stream" });
  await fs.mkdir(path.dirname(outPath), { recursive: true });
  await new Promise((resolve, reject) => {
    const writer = fsSync.createWriteStream(outPath);
    response.data.pipe(writer);
    writer.on("finish", resolve);
    writer.on("error", reject);
  });
  return outPath;
}

/**
 * Extract frames every N seconds using ffmpeg.
 * @param {Object} input
 * @param {string} input.videoPathOrUrl - local path OR remote URL
 * @param {number} [input.everySeconds]
 * @param {number} [input.maxFrames]
 * @returns {Promise<{workdir:string, frames:Array<{path:string, index:number, timestampMs:number}>}>}
 */
export async function extractFrames({ videoPathOrUrl, everySeconds = 2, maxFrames = 60 }) {
  const workdir = makeTempDir("resq-ai-frames");
  await fs.mkdir(workdir, { recursive: true });

  let inputPath = videoPathOrUrl;
  const isUrl = /^https?:\/\//i.test(videoPathOrUrl);
  if (isUrl) {
    if (!isMediaUrlAllowed(videoPathOrUrl)) {
      throw new Error("Video URL host is not allowlisted for processing");
    }
    inputPath = path.join(workdir, "source-video");
    await downloadToFile(videoPathOrUrl, inputPath);
  }

  const pattern = path.join(workdir, "frame-%05d.jpg");
  const fps = 1 / Math.max(1, everySeconds);

  await new Promise((resolve, reject) => {
    ffmpeg(inputPath)
      .outputOptions([
        "-vf",
        `fps=${fps}`,
        "-q:v",
        "3",
      ])
      .output(pattern)
      .on("end", resolve)
      .on("error", reject)
      .run();
  });

  const entries = await fs.readdir(workdir);
  const frameFiles = entries
    .filter((f) => f.startsWith("frame-") && f.endsWith(".jpg"))
    .sort()
    .slice(0, maxFrames);

  const frames = frameFiles.map((file, idx) => ({
    path: path.join(workdir, file),
    index: idx,
    timestampMs: idx * everySeconds * 1000,
  }));

  return { workdir, frames };
}

export async function safeRmDir(dir) {
  if (!dir) return;
  try {
    await fs.rm(dir, { recursive: true, force: true });
  } catch {
    // ignore
  }
}

