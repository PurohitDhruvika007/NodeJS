
import express from "express";

import {
    addToWaitingList,
    getWaitingList,
    updateWaitingListStatus
} from "../controllers/waitingListController.js";

import protect from "../middleware/authMiddleware.js";
import authorizeRoles from "../middleware/roleMiddleware.js";

const router = express.Router();

router.use(protect, authorizeRoles("Manager", "Employee"));

router.post("/", addToWaitingList);
router.get("/", getWaitingList);
router.patch("/:id/status", updateWaitingListStatus);

export default router;
