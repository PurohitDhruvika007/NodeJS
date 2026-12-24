
import express from "express";

import {
    getAdvertisements,
    getPublicAdvertisements
} from "../controllers/advertisementController.js";

import protect from "../middleware/authMiddleware.js";
import authorizeRoles from "../middleware/roleMiddleware.js";
import publicRestaurant from "../middleware/publicRestaurantMiddleware.js";

const router = express.Router();

// Public advertisements - Customer Display
router.get(
    "/public",
    publicRestaurant,
    getPublicAdvertisements
);

// Manager - View only advertisements
router.get(
    "/",
    protect,
    authorizeRoles("Manager"),
    getAdvertisements
);

export default router;
