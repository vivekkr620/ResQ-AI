import { Router } from "express";
import { analyze, generatePlan } from "../controllers/aiController.js";
import { protect } from "../middleware/authMiddleware.js";
import { validateBody } from "../middleware/validationMiddleware.js";

const router = Router();

router.post("/analyze", protect, validateBody([]), analyze);
router.post("/generate-plan", protect, validateBody(["incidentId"]), generatePlan);

export default router;

