
import express from "express";

import {
    createPurchase,
    getPurchases,
    getPurchaseById,
    addPurchasePayment,
    cancelPurchase
} from "../controllers/purchaseController.js";

import protect from "../middleware/authMiddleware.js";
import authorizeRoles from "../middleware/roleMiddleware.js";

const router = express.Router();

router.use(protect);
router.use(authorizeRoles("Manager"));

// Purchase management
router.get("/", getPurchases);
router.post("/", createPurchase);

// Purchase payment
router.post("/:id/payment", addPurchasePayment);

// Purchase cancellation
router.patch("/:id/cancel", cancelPurchase);

// Purchase details
router.get("/:id", getPurchaseById);

export default router;
