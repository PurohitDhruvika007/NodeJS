
import asyncHandler from "express-async-handler";
import mongoose from "mongoose";

import Subscription from "../models/Subscription.js";
import SubscriptionPlan from "../models/SubscriptionPlan.js";
import Restaurant from "../models/Restaurant.js";

// ======================================================
// DATE CALCULATION
// ======================================================

const calculateEndDate = (startDate, durationMonths, trialDays = 0) => {
    const endDate = new Date(startDate);

    if (trialDays > 0) {
        endDate.setDate(endDate.getDate() + trialDays);
        return endDate;
    }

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
// SYNC RESTAURANT STATUS
// Expiry does not deactivate the restaurant account.
// POS access is controlled by subscription middleware.
// ======================================================

const syncRestaurantStatus = async (restaurant, subscription) => {
    if (!restaurant || !subscription) return;

    const isCurrentSubscription =
        restaurant.currentSubscription?.toString() ===
        subscription._id.toString();

    if (!isCurrentSubscription) return;

    const now = new Date();

    if (subscription.status === "Suspended") {
        restaurant.status = "Suspended";
        restaurant.isActive = false;
    } else if (
        ["Trial", "Active"].includes(subscription.status) &&
        subscription.endDate > now &&
        ["Paid", "Not Required"].includes(subscription.paymentStatus)
    ) {
        restaurant.status = "Active";
        restaurant.isActive = true;
    } else if (
        ["Expired", "Cancelled"].includes(subscription.status) ||
        subscription.endDate <= now
    ) {
        if (subscription.endDate <= now &&
            ["Trial", "Active"].includes(subscription.status)) {
            subscription.status = "Expired";
            await subscription.save();
        }

        // Keep restaurant account available for Manager renewal login.
        // Subscription middleware will block POS access.
        restaurant.status = "Active";
        restaurant.isActive = true;
    } else {
        // Pending payment: Manager must be able to log in and pay.
        restaurant.status = "Active";
        restaurant.isActive = true;
    }

    await restaurant.save();
};

// ======================================================
// GET ALL SUBSCRIPTIONS
// GET /api/super-admin/subscriptions
// ======================================================

export const getAllSubscriptions = asyncHandler(async (req, res) => {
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

    const [subscriptions, total] = await Promise.all([
        Subscription.find(filter)
            .populate("restaurant", "restaurantName email phone")
            .populate("plan", "name durationMonths trialDays price currency")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean(),

        Subscription.countDocuments(filter)
    ]);

    res.status(200).json({
        success: true,
        subscriptions,
        pagination: {
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit)
        }
    });
});

// ======================================================
// GET SUBSCRIPTION DETAILS
// GET /api/super-admin/subscriptions/:id
// ======================================================

export const getSubscriptionById = asyncHandler(async (req, res) => {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400);
        throw new Error("Invalid subscription ID.");
    }

    const subscription = await Subscription.findById(id)
        .populate("restaurant")
        .populate("plan")
        .populate("createdBy", "name email");

    if (!subscription) {
        res.status(404);
        throw new Error("Subscription not found.");
    }

    res.status(200).json({
        success: true,
        subscription
    });
});

// ======================================================
// CREATE SUBSCRIPTION
// POST /api/super-admin/subscriptions
// ======================================================

export const createSubscription = asyncHandler(async (req, res) => {
    const { restaurantId, planId } = req.body;

    if (
        !mongoose.Types.ObjectId.isValid(restaurantId) ||
        !mongoose.Types.ObjectId.isValid(planId)
    ) {
        res.status(400);
        throw new Error("Valid restaurant and plan IDs are required.");
    }

    const [restaurant, plan] = await Promise.all([
        Restaurant.findById(restaurantId),
        SubscriptionPlan.findById(planId)
    ]);

    if (!restaurant) {
        res.status(404);
        throw new Error("Restaurant not found.");
    }

    if (!plan || !plan.isActive) {
        res.status(404);
        throw new Error("Active subscription plan not found.");
    }

    if (
        plan.isTrialPlan &&
        (!Number.isInteger(plan.trialDays) || plan.trialDays <= 0)
    ) {
        res.status(400);
        throw new Error("Trial plan must have valid trial days.");
    }

    if (
        !plan.isTrialPlan &&
        (![3, 6, 12].includes(Number(plan.durationMonths)))
    ) {
        res.status(400);
        throw new Error("Paid plan must have a valid 3, 6 or 12 month duration.");
    }

    if (
        !plan.isTrialPlan &&
        (!Number.isFinite(Number(plan.price)) || Number(plan.price) <= 0)
    ) {
        res.status(400);
        throw new Error("Paid plan must have a valid price.");
    }

    const now = new Date();

    const existingSubscription = await Subscription.findOne({
        restaurant: restaurant._id,
        status: { $in: ["Trial", "Active", "Pending"] },
        endDate: { $gt: now }
    });

    if (existingSubscription) {
        res.status(409);
        throw new Error(
            "Restaurant already has an active, pending or trial subscription."
        );
    }

    const startDate = now;

    const endDate = calculateEndDate(
        startDate,
        plan.durationMonths,
        plan.isTrialPlan ? plan.trialDays : 0
    );

    const isTrial = plan.isTrialPlan;

    const subscription = await Subscription.create({
        restaurant: restaurant._id,
        plan: plan._id,
        startDate,
        endDate,
        status: isTrial ? "Trial" : "Pending",
        amount: plan.price,
        currency: plan.currency || "INR",
        paymentStatus: isTrial ? "Not Required" : "Pending",
        createdBy: req.superAdmin._id
    });

    restaurant.currentSubscription = subscription._id;

    if (isTrial) {
        restaurant.status = "Active";
        restaurant.isActive = true;
        restaurant.trialStartDate = startDate;
        restaurant.trialEndDate = endDate;
    } else {
        // Keep the account available for Manager payment login.
        restaurant.status = "Active";
        restaurant.isActive = true;
    }

    await restaurant.save();

    res.status(201).json({
        success: true,
        message: isTrial
            ? "Trial subscription created successfully."
            : "Subscription created. Payment is pending.",
        subscription
    });
});

// ======================================================
// CANCEL SUBSCRIPTION
// PATCH /api/super-admin/subscriptions/:id/cancel
// ======================================================

export const cancelSubscription = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { reason } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400);
        throw new Error("Invalid subscription ID.");
    }

    const subscription = await Subscription.findById(id);

    if (!subscription) {
        res.status(404);
        throw new Error("Subscription not found.");
    }

    if (!["Trial", "Active", "Pending"].includes(subscription.status)) {
        res.status(400);
        throw new Error(
            "Only pending, active subscriptions or trials can be cancelled."
        );
    }

    subscription.status = "Cancelled";
    subscription.cancelledAt = new Date();
    subscription.cancellationReason = reason || "";

    await subscription.save();

    const restaurant = await Restaurant.findById(subscription.restaurant);

    await syncRestaurantStatus(restaurant, subscription);

    res.status(200).json({
        success: true,
        message: "Subscription cancelled successfully.",
        subscription
    });
});

// ======================================================
// UPDATE SUBSCRIPTION STATUS
// PATCH /api/super-admin/subscriptions/:id/status
// ======================================================

export const updateSubscriptionStatus = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;

    const allowedStatuses = [
        "Pending",
        "Trial",
        "Active",
        "Expired",
        "Cancelled",
        "Suspended"
    ];

    if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400);
        throw new Error("Invalid subscription ID.");
    }

    if (!allowedStatuses.includes(status)) {
        res.status(400);
        throw new Error("Invalid subscription status.");
    }

    const subscription = await Subscription.findById(id);

    if (!subscription) {
        res.status(404);
        throw new Error("Subscription not found.");
    }

    if (
        status === "Active" &&
        !["Paid", "Not Required"].includes(subscription.paymentStatus)
    ) {
        res.status(400);
        throw new Error(
            "Subscription cannot be activated before successful payment."
        );
    }

    if (
        status === "Trial" &&
        subscription.paymentStatus !== "Not Required"
    ) {
        res.status(400);
        throw new Error("Invalid payment status for a trial subscription.");
    }

    if (
        ["Active", "Trial"].includes(status) &&
        subscription.endDate <= new Date()
    ) {
        res.status(400);
        throw new Error("Expired subscription cannot be activated.");
    }

    if (status === "Trial") {
        const plan = await SubscriptionPlan.findById(subscription.plan);

        if (!plan?.isTrialPlan) {
            res.status(400);
            throw new Error("Only a trial plan can have Trial status.");
        }
    }

    subscription.status = status;

    if (status === "Cancelled" && !subscription.cancelledAt) {
        subscription.cancelledAt = new Date();
    }

    if (status !== "Cancelled") {
        subscription.cancelledAt = null;
    }

    await subscription.save();

    const restaurant = await Restaurant.findById(subscription.restaurant);

    await syncRestaurantStatus(restaurant, subscription);

    res.status(200).json({
        success: true,
        message: "Subscription status updated successfully.",
        subscription
    });
});
