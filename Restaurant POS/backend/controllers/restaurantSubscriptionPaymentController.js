
import asyncHandler from "express-async-handler";
import mongoose from "mongoose";
import crypto from "crypto";

import Restaurant from "../models/Restaurant.js";
import Subscription from "../models/Subscription.js";
import SubscriptionPlan from "../models/SubscriptionPlan.js";
import SubscriptionPayment from "../models/SubscriptionPayment.js";

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

const getRestaurantId = (req) => {
    const restaurantId =
        req.user?.restaurant?._id ||
        req.user?.restaurant;

    if (
        !restaurantId ||
        !mongoose.isValidObjectId(restaurantId)
    ) {
        const error = new Error("Restaurant account not found.");
        error.statusCode = 400;
        throw error;
    }

    return restaurantId;
};

// --------------------------------------------------
// SUBMIT RESTAURANT SUBSCRIPTION PAYMENT
// POST /api/subscription-payments
// MANAGER
// --------------------------------------------------

export const submitRestaurantSubscriptionPayment = asyncHandler(
    async (req, res) => {
        const restaurantId = getRestaurantId(req);

        const {
            subscriptionId,
            paymentMethod,
            transactionId,
            notes
        } = req.body;

        if (!mongoose.isValidObjectId(subscriptionId)) {
            res.status(400);
            throw new Error("Valid subscription ID is required.");
        }

        if (
            !["UPI", "Card", "Net Banking", "Cash", "Other"].includes(
                paymentMethod
            )
        ) {
            res.status(400);
            throw new Error("Invalid payment method.");
        }

        if (
            typeof transactionId !== "string" ||
            !transactionId.trim()
        ) {
            res.status(400);
            throw new Error("Transaction ID is required.");
        }

        if (notes && notes.length > 500) {
            res.status(400);
            throw new Error("Notes cannot exceed 500 characters.");
        }

        const restaurant = await Restaurant.findById(restaurantId);

        if (!restaurant) {
            res.status(404);
            throw new Error("Restaurant not found.");
        }

        const subscription = await Subscription.findOne({
            _id: subscriptionId,
            restaurant: restaurant._id
        }).populate("plan");

        if (!subscription) {
            res.status(404);
            throw new Error("Subscription not found.");
        }

        if (
            !restaurant.currentSubscription ||
            restaurant.currentSubscription.toString() !==
            subscription._id.toString()
        ) {
            res.status(400);
            throw new Error(
                "This is not your restaurant's current subscription."
            );
        }

        if (
            subscription.status === "Cancelled" ||
            subscription.status === "Suspended"
        ) {
            res.status(400);
            throw new Error(
                "Payment cannot be submitted for this subscription."
            );
        }

        const now = new Date();
        const endDate = new Date(subscription.endDate);

        const isExpired =
            subscription.status === "Expired" ||
            endDate <= now;

        if (!isExpired) {
            res.status(400);
            throw new Error(
                "Payment can only be submitted after your trial or subscription expires."
            );
        }

        if (!subscription.plan) {
            res.status(404);
            throw new Error("Subscription plan not found.");
        }

        const plan = subscription.plan;

        if (![3, 6, 12].includes(Number(plan.durationMonths))) {
            res.status(400);
            throw new Error("Invalid subscription plan duration.");
        }

        if (!plan.isActive || plan.isTrialPlan) {
            res.status(400);
            throw new Error("Selected subscription plan is not available.");
        }

        const amount = Number(plan.price);

        if (!Number.isFinite(amount) || amount <= 0) {
            res.status(400);
            throw new Error("Invalid subscription plan price.");
        }

        // Prevent duplicate pending payment requests for this restaurant.
        const existingPendingPayment =
            await SubscriptionPayment.findOne({
                restaurant: restaurant._id,
                subscription: subscription._id,
                status: "Pending"
            });

        if (existingPendingPayment) {
            res.status(409);
            throw new Error(
                "A payment request is already pending verification."
            );
        }

        const payment = await SubscriptionPayment.create({
            paymentId: `SUBPAY-${crypto.randomUUID()}`,
            restaurant: restaurant._id,
            subscription: subscription._id,
            plan: plan._id,
            amount,
            currency: plan.currency || "INR",
            paymentMethod,
            transactionId: transactionId.trim(),
            paymentGateway: "",
            status: "Pending",
            paidAt: null,
            notes: notes?.trim() || "",
            createdBy: null
        });

        // Keep subscription expired until Super Admin verifies payment.
        subscription.status = "Expired";
        subscription.paymentStatus = "Pending";
        subscription.amount = amount;
        subscription.currency = plan.currency || "INR";

        await subscription.save();

        const populatedPayment = await SubscriptionPayment.findOne({
            _id: payment._id,
            restaurant: restaurant._id
        })
            .populate(
                "restaurant",
                "restaurantName ownerName email"
            )
            .populate("subscription")
            .populate(
                "plan",
                "name durationMonths price currency"
            );

        res.status(201).json({
            success: true,
            message:
                "Payment submitted successfully. Waiting for Super Admin verification.",
            payment: populatedPayment
        });
    }
);

// --------------------------------------------------
// GET LOGGED-IN RESTAURANT SUBSCRIPTION PAYMENTS
// GET /api/subscription-payments
// MANAGER
// --------------------------------------------------

export const getMySubscriptionPayments = asyncHandler(
    async (req, res) => {
        const restaurantId = getRestaurantId(req);

        const payments = await SubscriptionPayment.find({
            restaurant: restaurantId
        })
            .populate(
                "subscription",
                "startDate endDate status paymentStatus"
            )
            .populate(
                "plan",
                "name durationMonths price currency"
            )
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: payments.length,
            payments
        });
    }
);
