import fs from "fs/promises";
import path from "path";
import crypto from "crypto";
import { v2 as cloudinary } from "cloudinary";
import { shouldUseCloudinary } from "../utils/mediaStorageMode.js";

const hasCloudinaryConfig =
  !!process.env.CLOUDINARY_CLOUD_NAME &&
  !!process.env.CLOUDINARY_API_KEY &&
  !!process.env.CLOUDINARY_API_SECRET;
const useCloudinary = shouldUseCloudinary();

if (hasCloudinaryConfig) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
}

function randomName(ext) {
  return `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext ? `.${ext}` : ""}`;
}

function inferExtFromPath(p) {
  const ext = path.extname(p || "").replace(".", "");
  return ext || "jpg";
}

/**
 * Store a server-generated frame and return a URL.
 * If Cloudinary is configured, uploads to Cloudinary (resource_type=image).
 * Otherwise, writes to local `uploads/frames`.
 *
 * @param {string} framePath
 * @returns {Promise<{url:string, publicId?:string|null, mimeType?:string|null, sizeBytes?:number|null}>}
 */
export async function storeFrameImage(framePath) {
  if (useCloudinary) {
    const result = await cloudinary.uploader.upload(framePath, {
      folder: "resq-ai/frames",
      resource_type: "image",
    });
    return {
      url: result.secure_url || result.url,
      publicId: result.public_id ?? null,
      mimeType: "image/jpeg",
      sizeBytes: result.bytes ?? null,
    };
  }

  await fs.mkdir(path.join("uploads", "frames"), { recursive: true });
  const ext = inferExtFromPath(framePath);
  const name = randomName(ext);
  const outPath = path.join("uploads", "frames", name);

  await fs.copyFile(framePath, outPath);
  const stat = await fs.stat(outPath);

  return {
    url: `/uploads/frames/${name}`,
    publicId: null,
    mimeType: "image/jpeg",
    sizeBytes: stat.size,
  };
}
