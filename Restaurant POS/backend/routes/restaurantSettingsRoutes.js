
import express from "express";

import {
    getRestaurantSettings,
    updateRestaurantSettings
} from "../controllers/restaurantSettingsController.js";

import protect from "../middleware/authMiddleware.js";
import authorizeRoles from "../middleware/roleMiddleware.js";
import upload from "../middleware/uploadMiddleware.js";

const router = express.Router();

// Public restaurant information
router.get("/", getRestaurantSettings);

// Only Manager can create or update restaurant settings
router.put(
    "/",
    protect,
    authorizeRoles("Manager"),
    upload.single("logo"),
    updateRestaurantSettings
);

export default router;
