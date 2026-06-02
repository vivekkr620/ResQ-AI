import { Router } from "express";
import rateLimit from "express-rate-limit";
import { protect } from "../middleware/authMiddleware.js";
import { validateBody } from "../middleware/validationMiddleware.js";
import { runVideoAnalysis } from "../controllers/videoAnalysisController.js";

const router = Router();

const videoRunLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many video analysis requests." },
});

router.post(
  "/run",
  videoRunLimiter,
  protect,
  validateBody(["incidentId", "mediaUrl"]),
  runVideoAnalysis,
);

export default router;
