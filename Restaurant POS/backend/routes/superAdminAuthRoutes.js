
import express from "express";

import {
    loginSuperAdmin,
    logoutSuperAdmin,
    getSuperAdminMe,
    changeSuperAdminPassword
} from "../controllers/superAdminAuthController.js";

import protectSuperAdmin from "../middleware/superAdminAuthMiddleware.js";

import {
    superAdminLoginValidator,
    changeSuperAdminPasswordValidator
} from "../validators/superAdminAuthValidator.js";

const router = express.Router();

router.post(
    "/login",
    superAdminLoginValidator,
    loginSuperAdmin
);

router.post(
    "/logout",
    logoutSuperAdmin
);

router.get(
    "/me",
    protectSuperAdmin,
    getSuperAdminMe
);

router.put(
    "/change-password",
    protectSuperAdmin,
    changeSuperAdminPasswordValidator,
    changeSuperAdminPassword
);

export default router;
