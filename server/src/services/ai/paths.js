import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * Repo public/ folder (Next.js static assets + disaster models).
 * server/src/services/ai -> ../../../../public
 */
export function getPublicRoot() {
  const fromEnv = process.env.PUBLIC_ROOT || process.env.MODELS_PUBLIC_ROOT;
  if (fromEnv && fs.existsSync(fromEnv)) {
    return path.resolve(fromEnv);
  }
  return path.resolve(__dirname, "../../../../public");
}

export function getModelsRoot() {
  const fromEnv = process.env.DISASTER_MODELS_ROOT;
  if (fromEnv && fs.existsSync(fromEnv)) {
    return path.resolve(fromEnv);
  }
  return path.join(getPublicRoot(), "models");
}

export const DISASTER_MODEL_IDS = ["flood", "fire", "earthquake", "landslide"];
