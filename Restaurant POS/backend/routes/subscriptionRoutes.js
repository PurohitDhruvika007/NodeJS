
import express from "express";

import protectSuperAdmin from "../middleware/superAdminAuthMiddleware.js";

import {
    getAllSubscriptionPlans,
    getActiveSubscriptionPlans,
    createSubscriptionPlan,
    updateSubscriptionPlan,
    deleteSubscriptionPlan
} from "../controllers/subscriptionPlanController.js";

import {
    getAllSubscriptions,
    getSubscriptionById,
    createSubscription,
    cancelSubscription,
    updateSubscriptionStatus
} from "../controllers/subscriptionController.js";

import {
    createSubscriptionPlanValidator,
    updateSubscriptionPlanValidator,
    createSubscriptionValidator,
    updateSubscriptionStatusValidator,
    cancelSubscriptionValidator
} from "../validators/subscriptionValidator.js";

const router = express.Router();

// Public subscription plans
router.get("/plans/public", getActiveSubscriptionPlans);

// Super Admin protected routes
router.use(protectSuperAdmin);

// Subscription plan management
router
    .route("/plans")
    .get(getAllSubscriptionPlans)
    .post(createSubscriptionPlanValidator, createSubscriptionPlan);

router
    .route("/plans/:id")
    .put(updateSubscriptionPlanValidator, updateSubscriptionPlan)
    .delete(deleteSubscriptionPlan);

// Subscription management
router
    .route("/")
    .get(getAllSubscriptions)
    .post(createSubscriptionValidator, createSubscription);

router.get("/:id", getSubscriptionById);

router.patch(
    "/:id/cancel",
    cancelSubscriptionValidator,
    cancelSubscription
);

router.patch(
    "/:id/status",
    updateSubscriptionStatusValidator,
    updateSubscriptionStatus
);

export default router;
