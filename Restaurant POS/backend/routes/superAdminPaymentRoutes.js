
import express from "express";

import protectSuperAdmin from "../middleware/superAdminAuthMiddleware.js";

import {
    getAllSubscriptionPayments,
    getSubscriptionPaymentById,
    createSubscriptionPayment,
    updateSubscriptionPaymentStatus
} from "../controllers/subscriptionPaymentController.js";

import {
    createSubscriptionPaymentValidator,
    updateSubscriptionPaymentStatusValidator
} from "../validators/subscriptionPaymentValidator.js";

const router = express.Router();

router.use(protectSuperAdmin);

router
    .route("/")
    .get(getAllSubscriptionPayments)
    .post(createSubscriptionPaymentValidator, createSubscriptionPayment);

router.get("/:id", getSubscriptionPaymentById);

router.patch(
    "/:id/status",
    updateSubscriptionPaymentStatusValidator,
    updateSubscriptionPaymentStatus
);

export default router;
