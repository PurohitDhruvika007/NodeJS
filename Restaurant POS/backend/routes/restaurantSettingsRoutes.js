
import express from "express";
import asyncHandler from "express-async-handler";

import {
    getRestaurantSettings,
    updateRestaurantSettings
} from "../controllers/restaurantSettingsController.js";

import protect, {
    optionalProtect
} from "../middleware/authMiddleware.js";

import authorizeRoles from "../middleware/roleMiddleware.js";
import upload from "../middleware/uploadMiddleware.js";
import publicRestaurant from "../middleware/publicRestaurantMiddleware.js";

const router = express.Router();

// Resolve the logged-in user's restaurant or public restaurant ID.
const resolveRestaurantContext = asyncHandler(
    async (req, res, next) => {
        if (req.user?.restaurant) {
            const restaurantId =
                req.user.restaurant?._id ||
                req.user.restaurant;

            req.restaurant = { _id: restaurantId };

            return next();
        }

        return publicRestaurant(req, res, next);
    }
);

// Public and authenticated restaurant settings.
router.get(
    "/",
    optionalProtect,
    resolveRestaurantContext,
    getRestaurantSettings
);

// Only Manager can update settings.
router.put(
    "/",
    protect,
    authorizeRoles("Manager"),
    upload.single("logo"),
    updateRestaurantSettings
);

export default router;
