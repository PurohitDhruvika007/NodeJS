
import express from "express";

import {
    loginUser,
    logoutUser,
    getMe,
    changePassword
} from "../controllers/authController.js";

import protect from "../middleware/authMiddleware.js";

import {
    loginValidator,
    changePasswordValidator
} from "../validators/authValidator.js";

const router = express.Router();

router.post("/login", loginValidator, loginUser);
router.post("/logout", logoutUser);
router.get("/me", protect, getMe);
router.put(
    "/change-password",
    protect,
    changePasswordValidator,
    changePassword
);

export default router;
