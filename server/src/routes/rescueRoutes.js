import { Router } from "express";
import { assignMission, getTeams, nearbyRescuers, updateMissionStatus } from "../controllers/rescueController.js";
import { authorize, protect } from "../middleware/authMiddleware.js";
import { validateBody } from "../middleware/validationMiddleware.js";

const router = Router();

router.post("/assign", protect, authorize("rescuer", "admin"), validateBody(["incidentId"]), assignMission);
router.put("/status", protect, authorize("rescuer", "admin"), validateBody(["missionId", "status"]), updateMissionStatus);
router.get("/teams", protect, getTeams);
router.get("/nearby", protect, nearbyRescuers);

export default router;

