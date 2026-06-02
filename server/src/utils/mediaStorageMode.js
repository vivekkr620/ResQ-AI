const configuredMode = (process.env.MEDIA_STORAGE || "").trim().toLowerCase();

export function shouldUseCloudinary() {
  const hasCloudinaryConfig =
    !!process.env.CLOUDINARY_CLOUD_NAME &&
    !!process.env.CLOUDINARY_API_KEY &&
    !!process.env.CLOUDINARY_API_SECRET;

  if (!hasCloudinaryConfig) {
    return false;
  }

  if (configuredMode === "local") {
    return false;
  }

  if (configuredMode === "cloudinary") {
    return true;
  }

  return process.env.NODE_ENV === "production";
}
