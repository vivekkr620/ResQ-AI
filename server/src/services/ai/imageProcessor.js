import fs from "fs/promises";
import path from "path";
import axios from "axios";
const ALLOWED_HOSTNAMES = new Set(
  (process.env.AI_MEDIA_FETCH_ALLOWED_HOSTS || "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean),
);

function addHostnameFromUrl(set, raw) {
  if (!raw) return;
  try {
    const u = new URL(raw);
    set.add(u.hostname.toLowerCase());
  } catch {
    // ignore
  }
}

function buildAllowedHosts() {
  const hosts = new Set(ALLOWED_HOSTNAMES);
  addHostnameFromUrl(hosts, process.env.NEXT_PUBLIC_APP_URL);
  addHostnameFromUrl(hosts, process.env.CORS_ORIGIN);
  addHostnameFromUrl(hosts, process.env.CLOUDINARY_URL);
  if (process.env.CLOUDINARY_CLOUD_NAME) {
    hosts.add("res.cloudinary.com");
  }
  hosts.add("api.cloudinary.com");
  return hosts;
}

/**
 * @param {string} urlStr
 * @returns {boolean}
 */
export function isMediaUrlAllowed(urlStr) {
  if (!urlStr || typeof urlStr !== "string") return false;
  if (urlStr.startsWith("/uploads/")) {
    const normalized = path.normalize(urlStr);
    return !normalized.includes("..");
  }
  if (!/^https?:\/\//i.test(urlStr)) return false;
  try {
    const u = new URL(urlStr);
    const hosts = buildAllowedHosts();
    if (hosts.size === 0) return true;
    return hosts.has(u.hostname.toLowerCase());
  } catch {
    return false;
  }
}

/**
 * Load image bytes from local uploads path or remote URL (allowlisted).
 * @param {string} mediaUrl
 * @returns {Promise<Buffer>}
 */
export async function loadImageBuffer(mediaUrl) {
  if (/^[\\/]+uploads[\\/]/.test(mediaUrl)) {
    const safe = path.normalize(mediaUrl).replace(/^(\.\.(\/|\\|$))+/, "");
    const rel = safe.replace(/^[\\/]+/, "");
    const base = path.resolve(process.cwd());
    const full = path.resolve(base, rel);
    if (!full.startsWith(base)) {
      throw new Error("Invalid media path");
    }
    return fs.readFile(full);
  }

  if (!isMediaUrlAllowed(mediaUrl)) {
    throw new Error("Media URL host is not allowlisted for AI fetch");
  }

  const res = await axios.get(mediaUrl, {
    responseType: "arraybuffer",
    timeout: 30000,
    maxContentLength: 25 * 1024 * 1024,
    validateStatus: (s) => s >= 200 && s < 300,
  });
  return Buffer.from(res.data);
}

/**
 * Decode + resize to square RGB float32 tensor [1, h, w, 3] in 0..1
 * @param {Buffer} buffer
 * @param {number} size
 * @returns {Promise<{ tensor: import("@tensorflow/tfjs").Tensor, dispose: () => void }>}
 */
export async function bufferToModelInputTensor(buffer, size = 224) {
  const sharp = (await import("sharp")).default;
  const { data, info } = await sharp(buffer)
    .rotate()
    .resize(size, size, { fit: "cover" })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  if (info.channels !== 3) {
    throw new Error(`Expected 3 channels, got ${info.channels}`);
  }

  const tf = await import("@tensorflow/tfjs");
  const float32 = new Float32Array(size * size * 3);
  for (let i = 0; i < size * size; i++) {
    const o = i * 3;
    float32[o] = data[o] / 255;
    float32[o + 1] = data[o + 1] / 255;
    float32[o + 2] = data[o + 2] / 255;
  }

  const tensor = tf.tensor4d(float32, [1, size, size, 3]);
  return {
    tensor,
    dispose: () => tensor.dispose(),
  };
}

/**
 * Full pipeline: URL -> tensor for inference.
 * @param {string} mediaUrl
 * @param {number} imageSize
 */
export async function prepareImageTensorForInference(mediaUrl, imageSize = 224) {
  const buf = await loadImageBuffer(mediaUrl);
  return bufferToModelInputTensor(buf, imageSize);
}
