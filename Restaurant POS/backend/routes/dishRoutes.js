
import express from "express";

import {
    createDish,
    getDishes,
    getDishById,
    updateDish,
    updateDishAvailability,
    deleteDish
} from "../controllers/dishController.js";

import protect, {
    optionalProtect
} from "../middleware/authMiddleware.js";

import authorizeRoles from "../middleware/roleMiddleware.js";
import upload from "../middleware/uploadMiddleware.js";

import {
    createDishValidator,
    updateDishValidator
} from "../validators/dishValidator.js";

const router = express.Router();

// Public menu route.
// If a Manager is logged in, their authentication is detected optionally.
router.get("/", optionalProtect, getDishes);

// Manager-only routes
router.use(protect, authorizeRoles("Manager"));

router.post(
    "/",
    upload.single("image"),
    createDishValidator,
    createDish
);

router.get("/:id", getDishById);

router.put(
    "/:id",
    upload.single("image"),
    updateDishValidator,
    updateDish
);

router.patch("/:id/availability", updateDishAvailability);

router.delete("/:id", deleteDish);

export default router;
