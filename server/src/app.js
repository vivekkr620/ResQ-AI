import express from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import morgan from "morgan";
import rateLimit from "express-rate-limit";
import fs from "fs";

import authRoutes from "./routes/authRoutes.js";
import incidentRoutes from "./routes/incidentRoutes.js";
import rescueRoutes from "./routes/rescueRoutes.js";
import aiRoutes from "./routes/aiRoutes.js";
import reportRoutes from "./routes/reportRoutes.js";
import alertRoutes from "./routes/alertRoutes.js";
import videoAnalysisRoutes from "./routes/videoAnalysisRoutes.js";
import emailTestRoutes from "./routes/emailTestRoutes.js";
import emergencyAlertRoutes from "./routes/emergencyAlertRoutes.js";

import { notFound, errorHandler } from "./middleware/errorMiddleware.js";

export function createApp({ io } = {}) {
  const app = express();

  app.set("trust proxy", 1);

  app.use(helmet());
  app.use(compression());
  app.use(express.json({ limit: "2mb" }));
  app.use(express.urlencoded({ extended: true }));

  const corsOrigin = process.env.CORS_ORIGIN || "http://localhost:3000";
  app.use(
    cors({
      origin: corsOrigin.split(",").map((s) => s.trim()),
      credentials: true,
    }),
  );

  app.use(
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 300,
      standardHeaders: "draft-8",
      legacyHeaders: false,
    }),
  );

  if (process.env.NODE_ENV !== "production") {
    app.use(morgan("dev"));
  } else {
    app.use(morgan("combined"));
  }

  // attach Socket.IO for controllers
  app.use((req, res, next) => {
    req.io = io || null;
    next();
  });

  // Local uploads (when Cloudinary isn't configured)
  if (!fs.existsSync("uploads")) {
    fs.mkdirSync("uploads", { recursive: true });
  }
  app.use("/uploads", express.static("uploads"));

  app.get("/api/health", (req, res) =>
    res.json({ success: true, data: { status: "ok" } }),
  );

  app.use("/api/auth", authRoutes);
  app.use("/api/incidents", incidentRoutes);
  app.use("/api/rescue", rescueRoutes);
  app.use("/api/ai", aiRoutes);
  app.use("/api/reports", reportRoutes);
  app.use("/api/alerts", alertRoutes);
  app.use("/api/video-analysis", videoAnalysisRoutes);
  app.use("/api/email", emailTestRoutes);
  app.use("/api/emergency", emergencyAlertRoutes);

  // Silence noisy browser/extension probes that are unrelated to the API.
  app.get("/favicon.ico", (req, res) => res.status(204).end());
  app.use("/hybridaction", (req, res) => res.status(204).end());

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
