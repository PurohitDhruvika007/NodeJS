
import express from "express";

import {
    createPayment,
    getPayments,
    refundPayment
} from "../controllers/paymentController.js";

import protect from "../middleware/authMiddleware.js";
import authorizeRoles from "../middleware/roleMiddleware.js";

const router = express.Router();

router.use(protect, authorizeRoles("Manager", "Employee"));

// Employee can collect payment
router.post("/", authorizeRoles("Employee"), createPayment);

// Manager and Employee can view permitted payment records
router.get("/", getPayments);

// Only Manager can refund a payment
router.patch("/:id/refund", authorizeRoles("Manager"), refundPayment);

export default router;
