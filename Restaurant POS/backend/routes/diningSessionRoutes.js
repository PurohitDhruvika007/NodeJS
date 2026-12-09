
import express from "express";
import {
    openDiningSession,
    getActiveSessions,
    getDiningSessionById,
    closeDiningSession
} from "../controllers/diningSessionController.js";
import protect from "../middleware/authMiddleware.js";
import authorizeRoles from "../middleware/roleMiddleware.js";

const router = express.Router();

router.use(protect, authorizeRoles("Manager", "Employee"));

router.post("/open", openDiningSession);
router.get("/active", getActiveSessions);
router.get("/:id", getDiningSessionById);
router.patch("/:id/close", closeDiningSession);

export default router;
