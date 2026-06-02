import multer from "multer";
import cloudinaryStorage from "multer-storage-cloudinary";
import { v2 as cloudinary } from "cloudinary";
import path from "path";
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

const ALLOWED_IMAGE = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);
const ALLOWED_VIDEO = new Set([
  "video/mp4",
  "video/webm",
  "video/quicktime",
]);

const IMAGE_MAX = Math.min(
  15 * 1024 * 1024,
  Number(process.env.UPLOAD_IMAGE_MAX_BYTES) || 10 * 1024 * 1024,
);
const VIDEO_MAX = Math.min(
  120 * 1024 * 1024,
  Number(process.env.UPLOAD_VIDEO_MAX_BYTES) || 80 * 1024 * 1024,
);

function sanitizeFilename(originalname) {
  const base = path.basename(originalname || "upload");
  const cleaned = String(base).replace(/[^a-zA-Z0-9._-]/g, "_");
  return cleaned.slice(0, 120) || "upload";
}

const localStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "uploads"),
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${sanitizeFilename(file.originalname)}`);
  },
});

const cloudStorage = cloudinaryStorage({
  cloudinary,
  params: async (req, file) => {
    const isVideo = file?.mimetype?.startsWith("video/");
    return {
      folder: "resq-ai/incidents",
      resource_type: isVideo ? "video" : "image",
    };
  },
});

function isAllowedImage(mimetype) {
  return !!mimetype && ALLOWED_IMAGE.has(String(mimetype).toLowerCase());
}

function isAllowedVideo(mimetype) {
  return !!mimetype && ALLOWED_VIDEO.has(String(mimetype).toLowerCase());
}

function isAllowedMedia(mimetype) {
  return isAllowedImage(mimetype) || isAllowedVideo(mimetype);
}

// Backwards compatible image-only uploader for existing incident routes.
export const upload = multer({
  storage: useCloudinary ? cloudStorage : localStorage,
  limits: { fileSize: IMAGE_MAX, files: 1 },
  fileFilter: (req, file, cb) => {
    if (!isAllowedImage(file.mimetype)) {
      return cb(
        new Error(
          "Only JPEG, PNG, WebP, or GIF images are allowed (max " +
            Math.round(IMAGE_MAX / 1024 / 1024) +
            "MB).",
        ),
      );
    }
    cb(null, true);
  },
});

// New multi-media uploader for reports (image + video).
export const uploadMedia = multer({
  storage: useCloudinary ? cloudStorage : localStorage,
  limits: { fileSize: VIDEO_MAX, files: 1 },
  fileFilter: (req, file, cb) => {
    if (!isAllowedMedia(file.mimetype)) {
      return cb(
        new Error(
          "Invalid media type. Allowed: JPEG, PNG, WebP, GIF, MP4, WebM, MOV.",
        ),
      );
    }
    cb(null, true);
  },
});

export function normalizeUploadedFile(file) {
  if (!file) return null;
  const raw = file.path || file.location || file.secure_url;
  const url =
    typeof raw === "string" && !/^https?:\/\//i.test(raw)
      ? `/uploads/${path.basename(raw)}`
      : raw;
  const publicId = file.filename || file.public_id;
  return { url, publicId, mimeType: file.mimetype };
}
