
import express from "express";

import {
    createDish,
    getDishes,
    getDishById,
    updateDish,
    updateDishAvailability,
    deleteDish
} from "../controllers/dishController.js";

import protect from "../middleware/authMiddleware.js";
import authorizeRoles from "../middleware/roleMiddleware.js";
import upload from "../middleware/uploadMiddleware.js";

const router = express.Router();

router.get("/", getDishes);

router.use(protect, authorizeRoles("Manager"));

router.post("/", upload.single("image"), createDish);
router.get("/:id", getDishById);
router.put("/:id", upload.single("image"), updateDish);
router.patch("/:id/availability", updateDishAvailability);
router.delete("/:id", deleteDish);

export default router;
