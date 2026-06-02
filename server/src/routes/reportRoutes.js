import { Router } from "express";
import rateLimit from "express-rate-limit";
import { protect } from "../middleware/authMiddleware.js";
import { uploadMedia } from "../middleware/uploadMiddleware.js";
import { validateBody, validateLatLng } from "../middleware/validationMiddleware.js";
import {
  createReport,
  getRecentAiIntelligence,
} from "../controllers/reportController.js";

const router = Router();

const reportAiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many AI reports. Try again later." },
});

router.get("/ai-feed", protect, getRecentAiIntelligence);

router.post(
  "/",
  reportAiLimiter,
  protect,
  uploadMedia.single("media"),
  validateBody(["title", "latitude", "longitude"]),
  validateLatLng,
  createReport,
);

export default router;

