
import express from "express";

import protectSuperAdmin from "../middleware/superAdminAuthMiddleware.js";

import {
    getSuperAdminDashboard
} from "../controllers/superAdminDashboardController.js";

const router = express.Router();

router.get(
    "/",
    protectSuperAdmin,
    getSuperAdminDashboard
);

export default router;
