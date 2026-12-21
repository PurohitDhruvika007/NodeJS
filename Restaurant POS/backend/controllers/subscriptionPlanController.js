
import asyncHandler from "express-async-handler";
import mongoose from "mongoose";

import SubscriptionPlan from "../models/SubscriptionPlan.js";
import Subscription from "../models/Subscription.js";

export const getAllSubscriptionPlans = asyncHandler(async (req, res) => {
    const plans = await SubscriptionPlan.find()
        .sort({ price: 1 })
        .lean();

    res.status(200).json({
        success: true,
        plans
    });
});

export const getActiveSubscriptionPlans = asyncHandler(async (req, res) => {
    const plans = await SubscriptionPlan.find({
        isActive: true
    })
        .sort({ price: 1 })
        .lean();

    res.status(200).json({
        success: true,
        plans
    });
});

export const createSubscriptionPlan = asyncHandler(async (req, res) => {
    const {
        name,
        description,
        durationMonths,
        trialDays,
        price,
        currency,
        features,
        maxUsers,
        isTrialPlan
    } = req.body;

    const existingPlan = await SubscriptionPlan.findOne({
        name: name.trim()
    });

    if (existingPlan) {
        res.status(409);
        throw new Error("A subscription plan with this name already exists.");
    }

    const plan = await SubscriptionPlan.create({
        name,
        description,
        durationMonths,
        trialDays,
        price,
        currency,
        features,
        maxUsers,
        isTrialPlan
    });

    res.status(201).json({
        success: true,
        message: "Subscription plan created successfully.",
        plan
    });
});

export const updateSubscriptionPlan = asyncHandler(async (req, res) => {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400);
        throw new Error("Invalid subscription plan ID.");
    }

    const plan = await SubscriptionPlan.findById(id);

    if (!plan) {
        res.status(404);
        throw new Error("Subscription plan not found.");
    }

    const allowedFields = [
        "name",
        "description",
        "durationMonths",
        "trialDays",
        "price",
        "currency",
        "features",
        "maxUsers",
        "isTrialPlan",
        "isActive"
    ];

    for (const field of allowedFields) {
        if (req.body[field] !== undefined) {
            plan[field] = req.body[field];
        }
    }

    const duplicatePlan = await SubscriptionPlan.findOne({
        name: plan.name.trim(),
        _id: { $ne: plan._id }
    });

    if (duplicatePlan) {
        res.status(409);
        throw new Error("Another subscription plan already uses this name.");
    }

    await plan.save();

    res.status(200).json({
        success: true,
        message: "Subscription plan updated successfully.",
        plan
    });
});

export const deleteSubscriptionPlan = asyncHandler(async (req, res) => {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400);
        throw new Error("Invalid subscription plan ID.");
    }

    const plan = await SubscriptionPlan.findById(id);

    if (!plan) {
        res.status(404);
        throw new Error("Subscription plan not found.");
    }

    const usedBySubscription = await Subscription.exists({
        plan: plan._id
    });

    if (usedBySubscription) {
        res.status(400);
        throw new Error(
            "This plan is already used by subscriptions. Deactivate it instead."
        );
    }

    await plan.deleteOne();

    res.status(200).json({
        success: true,
        message: "Subscription plan deleted successfully."
    });
});
