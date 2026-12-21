
import express from "express";

import {
    getSuperAdminNotifications,
    getSuperAdminUnreadCount,
    createSuperAdminNotification,
    markSuperAdminNotificationRead,
    markAllSuperAdminNotificationsRead,
    deleteSuperAdminNotification
} from "../controllers/superAdminNotificationController.js";

import { protectSuperAdmin } from "../middleware/superAdminAuthMiddleware.js";

import {
    createSuperAdminNotificationValidator
} from "../validators/superAdminNotificationValidator.js";

const router = express.Router();

router.use(protectSuperAdmin);

router.get("/unread-count", getSuperAdminUnreadCount);
router.get("/", getSuperAdminNotifications);

router.post(
    "/",
    createSuperAdminNotificationValidator,
    createSuperAdminNotification
);

router.patch("/mark-all-read", markAllSuperAdminNotificationsRead);
router.patch("/:id/read", markSuperAdminNotificationRead);

router.delete("/:id", deleteSuperAdminNotification);

export default router;
