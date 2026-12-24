
import express from "express";
import multer from "multer";

import protectSuperAdmin from "../middleware/superAdminAuthMiddleware.js";

import {
    getRestaurantAdvertisements,
    createAdvertisement,
    updateAdvertisement,
    deleteAdvertisement
} from "../controllers/superAdminAdvertisementController.js";

const router = express.Router();

const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 50 * 1024 * 1024,
        files: 1
    },
    fileFilter: (req, file, cb) => {
        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp",
            "image/gif",
            "video/mp4",
            "video/webm",
            "video/quicktime"
        ];

        if (!allowedTypes.includes(file.mimetype)) {
            return cb(new Error("Unsupported advertisement media type."));
        }

        cb(null, true);
    }
});

router.use(protectSuperAdmin);

router.get("/:restaurantId", getRestaurantAdvertisements);

router.post(
    "/:restaurantId",
    upload.single("media"),
    createAdvertisement
);

router.patch(
    "/:restaurantId/:id",
    upload.single("media"),
    updateAdvertisement
);

router.delete(
    "/:restaurantId/:id",
    deleteAdvertisement
);

export default router;
