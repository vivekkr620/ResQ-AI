import { Router } from "express";
import { protect } from "../middleware/authMiddleware.js";
import { getEmergencyAlerts } from "../controllers/reportController.js";

const router = Router();

router.get("/emergency", protect, getEmergencyAlerts);

export default router;

