import express from "express";

import {
    createAdvertisement,
    deleteAdvertisement,
    getAdvertisements,
    getPublicAdvertisements,
    updateAdvertisement
} from "../controllers/advertisementController.js";

import protect from "../middleware/authMiddleware.js";
import authorizeRoles from "../middleware/roleMiddleware.js";

import uploadAdvertisement from "../middleware/advertisementUploadMiddleware.js";

const router = express.Router();

// PUBLIC ROUTE
router.get("/public", getPublicAdvertisements);

// MANAGER ONLY ROUTES
router.use(
    protect,
    authorizeRoles("Manager")
);

router.get("/", getAdvertisements);

router.post(
    "/",
    uploadAdvertisement.single("media"),
    createAdvertisement
);

router.patch(
    "/:id",
    uploadAdvertisement.single("media"),
    updateAdvertisement
);

router.delete(
    "/:id",
    deleteAdvertisement
);

export default router;