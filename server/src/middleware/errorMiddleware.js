import { logger } from "../utils/logger.js";

export function notFound(req, res, next) {
  res.status(404);
  next(new Error(`Not found: ${req.method} ${req.originalUrl}`));
}

export function errorHandler(err, req, res, next) {
  const statusCode = res.statusCode && res.statusCode !== 200 ? res.statusCode : 500;

  const payload = {
    success: false,
    message: err?.message || "Server error",
  };

  if (process.env.NODE_ENV !== "production") {
    payload.stack = err?.stack;
  }

  if (statusCode >= 500) {
    logger.error(err);
  } else if (statusCode === 404) {
    logger.warn(`Not found: ${req.method} ${req.originalUrl}`);
  } else {
    logger.warn(err?.message || "Request failed");
  }
  res.status(statusCode).json(payload);
}

