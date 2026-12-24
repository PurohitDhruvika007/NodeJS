import express from "express";

import {
    getAdvertisements,
    getPublicAdvertisements
} from "../controllers/advertisementController.js";

import protect, {
    authorizeRoles
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Public advertisements - Customer Display
router.get("/public", getPublicAdvertisements);

// Manager - View only advertisements
router.get(
    "/",
    protect,
    authorizeRoles("Manager"),
    getAdvertisements
);

export default router;