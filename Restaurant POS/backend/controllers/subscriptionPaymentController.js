
import asyncHandler from "express-async-handler";
import crypto from "crypto";
import mongoose from "mongoose";

import SubscriptionPayment from "../models/SubscriptionPayment.js";
import Subscription from "../models/Subscription.js";
import SubscriptionPlan from "../models/SubscriptionPlan.js";
import Restaurant from "../models/Restaurant.js";

// ======================================================
// CALCULATE END DATE
// ======================================================

const calculateEndDate = (startDate, durationMonths) => {
    const endDate = new Date(startDate);
    const originalDay = endDate.getDate();

    endDate.setDate(1);
    endDate.setMonth(endDate.getMonth() + Number(durationMonths));

    const lastDayOfMonth = new Date(
        endDate.getFullYear(),
        endDate.getMonth() + 1,
        0
    ).getDate();

    endDate.setDate(Math.min(originalDay, lastDayOfMonth));

    return endDate;
};

// ======================================================
// ACTIVATE OR RENEW SUBSCRIPTION AFTER SUCCESSFUL PAYMENT
// ======================================================

const activateSubscriptionAfterPayment = async (subscription, restaurant) => {
    const plan = await SubscriptionPlan.findById(subscription.plan);

    if (!plan || !plan.isActive) {
        throw new Error("Active subscription plan not found.");
    }

    const durationMonths = Number(plan.durationMonths);

    if (![3, 6, 12].includes(durationMonths)) {
        throw new Error("Invalid subscription plan duration.");
    }

    if (plan.isTrialPlan) {
        throw new Error("A trial plan cannot be activated through paid renewal.");
    }

    const now = new Date();

    const existingStartDate = new Date(subscription.startDate);
    const existingEndDate = new Date(subscription.endDate);

    // Keep the dates already assigned to a newly created
    // pending subscription if they are still valid.
    const hasValidScheduledPeriod =
        !Number.isNaN(existingStartDate.getTime()) &&
        !Number.isNaN(existingEndDate.getTime()) &&
        existingEndDate > now &&
        existingEndDate > existingStartDate;

    let newStartDate;
    let newEndDate;

    if (hasValidScheduledPeriod) {
        newStartDate = existingStartDate;
        newEndDate = existingEndDate;
    } else {
        // Expired subscription renewal starts from payment date.
        newStartDate = now;
        newEndDate = calculateEndDate(
            newStartDate,
            durationMonths
        );
    }

    subscription.startDate = newStartDate;
    subscription.endDate = newEndDate;
    subscription.status = "Active";
    subscription.paymentStatus = "Paid";
    subscription.amount = Number(plan.price);
    subscription.currency = plan.currency || "INR";

    await subscription.save();

    restaurant.currentSubscription = subscription._id;
    restaurant.status = "Active";
    restaurant.isActive = true;

    await restaurant.save();

    return subscription;
};

// ======================================================
// GET ALL SUBSCRIPTION PAYMENTS
// GET /api/super-admin/payments
// ======================================================

export const getAllSubscriptionPayments = asyncHandler(
    async (req, res) => {
        const page = Math.max(Number(req.query.page) || 1, 1);

        const limit = Math.min(
            Math.max(Number(req.query.limit) || 10, 1),
            100
        );

        const skip = (page - 1) * limit;

        const filter = {};

        if (req.query.status) {
            filter.status = req.query.status;
        }

        if (req.query.restaurant) {
            if (!mongoose.Types.ObjectId.isValid(req.query.restaurant)) {
                res.status(400);
                throw new Error("Invalid restaurant ID.");
            }

            filter.restaurant = req.query.restaurant;
        }

        const [payments, total] = await Promise.all([
            SubscriptionPayment.find(filter)
                .populate(
                    "restaurant",
                    "restaurantName ownerName email phone"
                )
                .populate("subscription")
                .populate("plan", "name durationMonths price currency")
                .populate("createdBy", "name email")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit),

            SubscriptionPayment.countDocuments(filter)
        ]);

        res.status(200).json({
            success: true,
            payments,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit)
            }
        });
    }
);

// ======================================================
// GET SUBSCRIPTION PAYMENT BY ID
// GET /api/super-admin/payments/:id
// ======================================================

export const getSubscriptionPaymentById = asyncHandler(
    async (req, res) => {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            res.status(400);
            throw new Error("Invalid payment ID.");
        }

        const payment = await SubscriptionPayment.findById(req.params.id)
            .populate(
                "restaurant",
                "restaurantName ownerName email phone address"
            )
            .populate("subscription")
            .populate("plan", "name durationMonths price currency")
            .populate("createdBy", "name email");

        if (!payment) {
            res.status(404);
            throw new Error("Subscription payment not found.");
        }

        res.status(200).json({
            success: true,
            payment
        });
    }
);

// ======================================================
// CREATE SUBSCRIPTION PAYMENT
// POST /api/super-admin/payments
// ======================================================

export const createSubscriptionPayment = asyncHandler(
    async (req, res) => {
        const {
            subscriptionId,
            amount,
            paymentMethod,
            transactionId,
            paymentGateway,
            status = "Pending",
            notes
        } = req.body;

        if (!mongoose.Types.ObjectId.isValid(subscriptionId)) {
            res.status(400);
            throw new Error("Valid subscription ID is required.");
        }

        const allowedPaymentStatuses = [
            "Pending",
            "Success",
            "Failed"
        ];

        if (!allowedPaymentStatuses.includes(status)) {
            res.status(400);
            throw new Error("Invalid payment status.");
        }

        const subscription = await Subscription.findById(subscriptionId);

        if (!subscription) {
            res.status(404);
            throw new Error("Subscription not found.");
        }

        if (subscription.status === "Cancelled") {
            res.status(400);
            throw new Error(
                "Payment cannot be created for a cancelled subscription."
            );
        }

        if (subscription.status === "Suspended") {
            res.status(400);
            throw new Error(
                "Payment cannot be created for a suspended subscription."
            );
        }

        if (subscription.status === "Trial") {
            res.status(400);
            throw new Error(
                "Trial subscriptions do not require payment."
            );
        }

        if (subscription.paymentStatus === "Paid") {
            res.status(400);
            throw new Error("This subscription is already paid.");
        }

        if (
            !Number.isFinite(Number(amount)) ||
            Number(amount) !== Number(subscription.amount)
        ) {
            res.status(400);
            throw new Error(
                "Payment amount does not match subscription amount."
            );
        }

        const restaurant = await Restaurant.findById(
            subscription.restaurant
        );

        if (!restaurant) {
            res.status(404);
            throw new Error("Restaurant not found.");
        }

        const payment = await SubscriptionPayment.create({
            paymentId: `SUBPAY-${crypto.randomUUID()}`,
            restaurant: subscription.restaurant,
            subscription: subscription._id,
            plan: subscription.plan,
            amount: Number(amount),
            currency: subscription.currency || "INR",
            paymentMethod,
            transactionId: transactionId || "",
            paymentGateway: paymentGateway || "",
            status,
            paidAt: status === "Success" ? new Date() : null,
            notes: notes || "",
            createdBy: req.superAdmin._id
        });

        if (status === "Success") {
            await activateSubscriptionAfterPayment(
                subscription,
                restaurant
            );
        } else {
            subscription.paymentStatus =
                status === "Failed" ? "Failed" : "Pending";

            await subscription.save();
        }

        const populatedPayment = await SubscriptionPayment.findById(
            payment._id
        )
            .populate("restaurant", "restaurantName ownerName email")
            .populate("subscription")
            .populate("plan", "name durationMonths price currency")
            .populate("createdBy", "name email");

        res.status(201).json({
            success: true,
            message:
                status === "Success"
                    ? "Payment successful. Subscription activated."
                    : "Subscription payment created successfully.",
            payment: populatedPayment
        });
    }
);

// ======================================================
// UPDATE SUBSCRIPTION PAYMENT STATUS
// PATCH /api/super-admin/payments/:id/status
// ======================================================

export const updateSubscriptionPaymentStatus = asyncHandler(
    async (req, res) => {
        const { status, transactionId, notes } = req.body;

        const allowedStatuses = [
            "Pending",
            "Success",
            "Failed",
            "Refunded"
        ];

        if (!allowedStatuses.includes(status)) {
            res.status(400);
            throw new Error("Invalid payment status.");
        }

        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            res.status(400);
            throw new Error("Invalid payment ID.");
        }

        const payment = await SubscriptionPayment.findById(req.params.id);

        if (!payment) {
            res.status(404);
            throw new Error("Subscription payment not found.");
        }

        if (payment.status === "Success") {
            res.status(400);
            throw new Error(
                "Successful payment status cannot be changed."
            );
        }

        if (payment.status === "Refunded") {
            res.status(400);
            throw new Error(
                "Refunded payment status cannot be changed."
            );
        }

        const subscription = await Subscription.findById(
            payment.subscription
        );

        if (!subscription) {
            res.status(404);
            throw new Error("Related subscription not found.");
        }

        const restaurant = await Restaurant.findById(
            payment.restaurant
        );

        if (!restaurant) {
            res.status(404);
            throw new Error("Related restaurant not found.");
        }

        if (status === "Success") {
            if (subscription.paymentStatus === "Paid") {
                res.status(400);
                throw new Error("Subscription is already paid.");
            }

            payment.paidAt = new Date();

            await activateSubscriptionAfterPayment(
                subscription,
                restaurant
            );
        } else if (status === "Failed") {
            subscription.paymentStatus = "Failed";
            await subscription.save();
        } else if (status === "Pending") {
            subscription.paymentStatus = "Pending";
            await subscription.save();
        } else if (status === "Refunded") {
            payment.paidAt = payment.paidAt || new Date();

            subscription.paymentStatus = "Refunded";
            subscription.status = "Cancelled";

            await subscription.save();

            // Do not deactivate the restaurant account.
            // Manager must retain the ability to contact admin
            // or initiate a new subscription.
            if (
                restaurant.currentSubscription &&
                restaurant.currentSubscription.toString() ===
                subscription._id.toString()
            ) {
                restaurant.status = "Active";
                restaurant.isActive = true;
                await restaurant.save();
            }
        }

        payment.status = status;

        if (transactionId !== undefined) {
            payment.transactionId = transactionId;
        }

        if (notes !== undefined) {
            payment.notes = notes;
        }

        await payment.save();

        const updatedPayment = await SubscriptionPayment.findById(
            payment._id
        )
            .populate("restaurant", "restaurantName ownerName email")
            .populate("subscription")
            .populate("plan", "name durationMonths price currency")
            .populate("createdBy", "name email");

        res.status(200).json({
            success: true,
            message:
                status === "Success"
                    ? "Payment verified successfully. Subscription renewed and restaurant activated."
                    : `Payment status updated to ${status}.`,
            payment: updatedPayment
        });
    }
);
