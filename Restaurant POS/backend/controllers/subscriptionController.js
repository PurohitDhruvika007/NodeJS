
import asyncHandler from "express-async-handler";
import mongoose from "mongoose";

import Subscription from "../models/Subscription.js";
import SubscriptionPlan from "../models/SubscriptionPlan.js";
import Restaurant from "../models/Restaurant.js";

const calculateEndDate = (startDate, durationMonths, trialDays) => {
    const endDate = new Date(startDate);

    if (trialDays > 0) {
        endDate.setDate(endDate.getDate() + trialDays);
        return endDate;
    }

    const originalDay = endDate.getDate();

    endDate.setDate(1);
    endDate.setMonth(endDate.getMonth() + durationMonths);

    const lastDayOfMonth = new Date(
        endDate.getFullYear(),
        endDate.getMonth() + 1,
        0
    ).getDate();

    endDate.setDate(Math.min(originalDay, lastDayOfMonth));

    return endDate;
};

const syncRestaurantStatus = async (restaurant, subscription) => {
    if (!restaurant || !subscription) return;

    const isCurrentSubscription =
        restaurant.currentSubscription?.toString() ===
        subscription._id.toString();

    if (!isCurrentSubscription) return;

    const now = new Date();

    if (
        ["Active", "Trial"].includes(subscription.status) &&
        subscription.endDate > now &&
        ["Paid", "Not Required"].includes(subscription.paymentStatus)
    ) {
        restaurant.status = "Active";
        restaurant.isActive = true;
    } else if (subscription.status === "Suspended") {
        restaurant.status = "Suspended";
        restaurant.isActive = false;
    } else if (
        subscription.status === "Expired" ||
        subscription.status === "Cancelled" ||
        subscription.endDate <= now
    ) {
        restaurant.status = "Inactive";
        restaurant.isActive = false;

        if (subscription.endDate <= now) {
            subscription.status = "Expired";
            await subscription.save();
        }
    } else {
        restaurant.status = "Pending";
        restaurant.isActive = false;
    }

    await restaurant.save();
};

// @desc Get all subscriptions
// @route GET /api/super-admin/subscriptions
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
            .populate("plan", "name durationMonths trialDays price")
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

// @desc Get subscription details
// @route GET /api/super-admin/subscriptions/:id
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

// @desc Create subscription
// @route POST /api/super-admin/subscriptions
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
        (!Number.isInteger(plan.durationMonths) || plan.durationMonths <= 0)
    ) {
        res.status(400);
        throw new Error("Paid plan must have a valid duration.");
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
        currency: plan.currency,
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
        restaurant.status = "Pending";
        restaurant.isActive = false;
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

// @desc Cancel subscription
// @route PATCH /api/super-admin/subscriptions/:id/cancel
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

// @desc Update subscription status
// @route PATCH /api/super-admin/subscriptions/:id/status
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

    await subscription.save();

    const restaurant = await Restaurant.findById(subscription.restaurant);

    await syncRestaurantStatus(restaurant, subscription);

    res.status(200).json({
        success: true,
        message: "Subscription status updated successfully.",
        subscription
    });
});
