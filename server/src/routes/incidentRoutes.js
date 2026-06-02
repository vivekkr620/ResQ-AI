import { Router } from "express";
import {
  createIncident,
  deleteIncident,
  getIncidentById,
  getIncidents,
  getMyIncidents,
  updateIncident,
} from "../controllers/incidentController.js";
import { authorize, protect } from "../middleware/authMiddleware.js";
import { upload } from "../middleware/uploadMiddleware.js";
import { validateBody, validateLatLng } from "../middleware/validationMiddleware.js";

const router = Router();

router.post(
  "/",
  protect,
  upload.single("image"),
  validateBody(["title", "latitude", "longitude"]),
  validateLatLng,
  createIncident
);

router.get("/", protect, getIncidents);
router.get("/mine", protect, getMyIncidents);
router.get("/:id", protect, getIncidentById);
router.put("/:id", protect, authorize("admin"), updateIncident);
router.delete("/:id", protect, authorize("admin"), deleteIncident);

export default router;
