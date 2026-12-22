
import express from "express";

import {
    submitRestaurantSubscriptionPayment,
    getMySubscriptionPayments
} from "../controllers/restaurantSubscriptionPaymentController.js";

import { protectAccount } from "../middleware/authMiddleware.js";
import authorizeRoles from "../middleware/roleMiddleware.js";

const router = express.Router();

router.use(protectAccount, authorizeRoles("Manager"));

router.get("/", getMySubscriptionPayments);
router.post("/", submitRestaurantSubscriptionPayment);

export default router;
