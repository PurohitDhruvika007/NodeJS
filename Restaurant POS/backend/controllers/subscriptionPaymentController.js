
import asyncHandler from "express-async-handler";
import mongoose from "mongoose";
import crypto from "crypto";

import SubscriptionPayment from "../models/SubscriptionPayment.js";
import Subscription from "../models/Subscription.js";
import Restaurant from "../models/Restaurant.js";

// @desc Get all subscription payments
// @route GET /api/super-admin/payments
export const getAllSubscriptionPayments = asyncHandler(async (req, res) => {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));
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
            .populate("restaurant", "restaurantName email phone")
            .populate("subscription", "startDate endDate status")
            .populate("plan", "name durationMonths price")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean(),

        SubscriptionPayment.countDocuments(filter)
    ]);

    res.status(200).json({
        success: true,
        payments,
        pagination: {
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit)
        }
    });
});

// @desc Get single subscription payment
// @route GET /api/super-admin/payments/:id
export const getSubscriptionPaymentById = asyncHandler(async (req, res) => {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400);
        throw new Error("Invalid payment ID.");
    }

    const payment = await SubscriptionPayment.findById(id)
        .populate("restaurant")
        .populate("subscription")
        .populate("plan");

    if (!payment) {
        res.status(404);
        throw new Error("Subscription payment not found.");
    }

    res.status(200).json({
        success: true,
        payment
    });
});

// @desc Record subscription payment
// @route POST /api/super-admin/payments
export const createSubscriptionPayment = asyncHandler(async (req, res) => {
    const {
        subscriptionId,
        amount,
        paymentMethod,
        transactionId,
        paymentGateway,
        status,
        notes
    } = req.body;

    if (!mongoose.Types.ObjectId.isValid(subscriptionId)) {
        res.status(400);
        throw new Error("Invalid subscription ID.");
    }

    const subscription = await Subscription.findById(subscriptionId);

    if (!subscription) {
        res.status(404);
        throw new Error("Subscription not found.");
    }

    if (subscription.status === "Cancelled") {
        res.status(400);
        throw new Error("Cannot record payment for a cancelled subscription.");
    }

    if (subscription.paymentStatus === "Paid") {
        res.status(409);
        throw new Error("This subscription has already been paid.");
    }

    if (Number(amount) !== Number(subscription.amount)) {
        res.status(400);
        throw new Error("Payment amount must match the subscription amount.");
    }

    const paymentStatus = status || "Pending";

    if (!["Pending", "Success", "Failed"].includes(paymentStatus)) {
        res.status(400);
        throw new Error("Invalid payment status.");
    }

    const payment = await SubscriptionPayment.create({
        paymentId: `SUBPAY-${crypto.randomUUID()}`,
        restaurant: subscription.restaurant,
        subscription: subscription._id,
        plan: subscription.plan,
        amount: subscription.amount,
        currency: subscription.currency,
        paymentMethod,
        transactionId,
        paymentGateway,
        status: paymentStatus,
        paidAt: paymentStatus === "Success" ? new Date() : null,
        notes,
        createdBy: req.superAdmin._id
    });

    if (paymentStatus === "Success") {
        subscription.paymentStatus = "Paid";

        if (subscription.endDate < new Date()) {
            subscription.status = "Expired";
        } else {
            subscription.status = "Active";
        }

        await subscription.save();

        const restaurant = await Restaurant.findById(subscription.restaurant);

        if (restaurant) {
            restaurant.currentSubscription = subscription._id;

            if (subscription.status === "Active") {
                restaurant.status = "Active";
                restaurant.isActive = true;
            } else {
                restaurant.status = "Inactive";
                restaurant.isActive = false;
            }

            await restaurant.save();
        }
    } else if (paymentStatus === "Failed") {
        subscription.paymentStatus = "Failed";
        await subscription.save();
    }

    res.status(201).json({
        success: true,
        message: "Subscription payment recorded successfully.",
        payment
    });
});

// @desc Update subscription payment status
// @route PATCH /api/super-admin/payments/:id/status
export const updateSubscriptionPaymentStatus = asyncHandler(
    async (req, res) => {
        const { id } = req.params;
        const { status, transactionId, notes } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            res.status(400);
            throw new Error("Invalid payment ID.");
        }

        if (!["Pending", "Success", "Failed", "Refunded"].includes(status)) {
            res.status(400);
            throw new Error("Invalid payment status.");
        }

        const payment = await SubscriptionPayment.findById(id);

        if (!payment) {
            res.status(404);
            throw new Error("Subscription payment not found.");
        }

        if (payment.status === "Refunded") {
            res.status(400);
            throw new Error("Refunded payments cannot be modified.");
        }

        if (payment.status === "Success" && status !== "Refunded") {
            res.status(400);
            throw new Error("Successful payment can only be refunded.");
        }

        payment.status = status;

        if (transactionId !== undefined) {
            payment.transactionId = transactionId;
        }

        if (notes !== undefined) {
            payment.notes = notes;
        }

        payment.paidAt = status === "Success" ? new Date() : null;

        await payment.save();

        const subscription = await Subscription.findById(payment.subscription);

        if (subscription) {
            if (status === "Success") {
                subscription.paymentStatus = "Paid";

                if (subscription.endDate < new Date()) {
                    subscription.status = "Expired";
                } else {
                    subscription.status = "Active";
                }
            } else if (status === "Failed") {
                subscription.paymentStatus = "Failed";
            } else if (status === "Refunded") {
                subscription.paymentStatus = "Refunded";
                subscription.status = "Cancelled";
            } else {
                subscription.paymentStatus = "Pending";
            }

            await subscription.save();

            const restaurant = await Restaurant.findById(
                subscription.restaurant
            );

            if (
                restaurant &&
                restaurant.currentSubscription?.toString() ===
                subscription._id.toString()
            ) {
                if (subscription.status === "Active") {
                    restaurant.status = "Active";
                    restaurant.isActive = true;
                } else if (subscription.status === "Cancelled") {
                    restaurant.status = "Inactive";
                    restaurant.isActive = false;
                }

                await restaurant.save();
            }
        }

        res.status(200).json({
            success: true,
            message: "Subscription payment status updated successfully.",
            payment
        });
    }
);
