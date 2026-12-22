
import asyncHandler from "express-async-handler";
import crypto from "crypto";

import SubscriptionPayment from "../models/SubscriptionPayment.js";
import Subscription from "../models/Subscription.js";
import SubscriptionPlan from "../models/SubscriptionPlan.js";
import Restaurant from "../models/Restaurant.js";

// Activate or renew subscription after successful payment
const activateSubscriptionAfterPayment = async (subscription, restaurant) => {
    const plan = await SubscriptionPlan.findById(subscription.plan);

    if (!plan) {
        throw new Error("Subscription plan not found.");
    }

    if (![3, 6, 12].includes(Number(plan.durationMonths))) {
        throw new Error("Invalid subscription plan duration.");
    }

    const now = new Date();
    const oldEndDate = new Date(subscription.endDate);

    // If subscription is still active, extend from its existing end date.
    // If expired, start the new subscription from today.
    const newStartDate =
        oldEndDate > now && subscription.status === "Active"
            ? oldEndDate
            : now;

    const newEndDate = new Date(newStartDate);
    newEndDate.setMonth(
        newEndDate.getMonth() + Number(plan.durationMonths)
    );

    subscription.startDate = newStartDate;
    subscription.endDate = newEndDate;
    subscription.status = "Active";
    subscription.paymentStatus = "Paid";
    subscription.amount = plan.price;
    subscription.currency = plan.currency || "INR";

    await subscription.save();

    restaurant.currentSubscription = subscription._id;
    restaurant.status = "Active";
    restaurant.isActive = true;

    await restaurant.save();

    return subscription;
};

// @desc    Get all subscription payments
// @route   GET /api/super-admin/payments
// @access  Super Admin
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

// @desc    Get subscription payment by ID
// @route   GET /api/super-admin/payments/:id
// @access  Super Admin
export const getSubscriptionPaymentById = asyncHandler(
    async (req, res) => {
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

// @desc    Create subscription payment
// @route   POST /api/super-admin/payments
// @access  Super Admin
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

        if (Number(amount) !== Number(subscription.amount)) {
            res.status(400);
            throw new Error("Payment amount does not match subscription amount.");
        }

        if (subscription.paymentStatus === "Paid") {
            res.status(400);
            throw new Error("This subscription is already paid.");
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
            subscription.paymentStatus = status === "Failed"
                ? "Failed"
                : "Pending";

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

// @desc    Update subscription payment status
// @route   PATCH /api/super-admin/payments/:id/status
// @access  Super Admin
export const updateSubscriptionPaymentStatus = asyncHandler(
    async (req, res) => {
        const { status, transactionId, notes } = req.body;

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

        payment.status = status;

        if (transactionId !== undefined) {
            payment.transactionId = transactionId;
        }

        if (notes !== undefined) {
            payment.notes = notes;
        }

        if (status === "Success") {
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

            if (
                restaurant.currentSubscription &&
                restaurant.currentSubscription.toString() ===
                subscription._id.toString()
            ) {
                restaurant.status = "Inactive";
                restaurant.isActive = false;

                await restaurant.save();
            }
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
