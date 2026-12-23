
import asyncHandler from "express-async-handler";
import mongoose from "mongoose";

import SubscriptionPlan from "../models/SubscriptionPlan.js";
import Subscription from "../models/Subscription.js";

// @desc    Get all subscription plans
// @route   GET /api/super-admin/subscriptions/plans
// @access  Super Admin
export const getAllSubscriptionPlans = asyncHandler(
    async (req, res) => {
        const plans = await SubscriptionPlan.find()
            .sort({ price: 1, createdAt: 1 })
            .lean();

        res.status(200).json({
            success: true,
            plans
        });
    }
);

// @desc    Get active subscription plans (Public)
// @route   GET /api/super-admin/subscriptions/plans/public
// @access  Public
export const getActiveSubscriptionPlans = asyncHandler(
    async (req, res) => {
        const plans = await SubscriptionPlan.find({
            isActive: true
        })
            .sort({ price: 1, durationMonths: 1 })
            .lean();

        res.status(200).json({
            success: true,
            plans
        });
    }
);

// @desc    Create subscription plan
// @route   POST /api/super-admin/subscriptions/plans
// @access  Super Admin
export const createSubscriptionPlan = asyncHandler(
    async (req, res) => {
        const {
            name,
            description,
            durationMonths,
            trialDays,
            price,
            currency,
            features,
            maxUsers,
            isTrialPlan,
            isActive
        } = req.body;

        const trimmedName =
            typeof name === "string" ? name.trim() : "";

        if (!trimmedName) {
            return res.status(400).json({
                success: false,
                message: "Plan name is required."
            });
        }

        const duration = Number(durationMonths);
        const planPrice = Number(price);

        if (
            !Number.isInteger(duration) ||
            duration < 0 ||
            duration > 12
        ) {
            return res.status(400).json({
                success: false,
                message: "Duration must be between 0 and 12 months."
            });
        }

        if (!Number.isFinite(planPrice) || planPrice < 0) {
            return res.status(400).json({
                success: false,
                message: "Plan price must be a valid non-negative number."
            });
        }

        const existingPlan = await SubscriptionPlan.findOne({
            name: trimmedName
        });

        if (existingPlan) {
            return res.status(409).json({
                success: false,
                message: "A subscription plan with this name already exists."
            });
        }

        const plan = await SubscriptionPlan.create({
            name: trimmedName,
            description,
            durationMonths: duration,
            trialDays,
            price: planPrice,
            currency,
            features,
            maxUsers,
            isTrialPlan,
            isActive
        });

        res.status(201).json({
            success: true,
            message: "Subscription plan created successfully.",
            plan
        });
    }
);

// @desc    Update subscription plan
// @route   PUT /api/super-admin/subscriptions/plans/:id
// @access  Super Admin
export const updateSubscriptionPlan = asyncHandler(
    async (req, res) => {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid subscription plan ID."
            });
        }

        const plan = await SubscriptionPlan.findById(id);

        if (!plan) {
            return res.status(404).json({
                success: false,
                message: "Subscription plan not found."
            });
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

        const updates = {};

        allowedFields.forEach((field) => {
            if (
                Object.prototype.hasOwnProperty.call(
                    req.body,
                    field
                )
            ) {
                updates[field] = req.body[field];
            }
        });

        if (
            updates.name !== undefined &&
            typeof updates.name === "string"
        ) {
            updates.name = updates.name.trim();

            if (!updates.name) {
                return res.status(400).json({
                    success: false,
                    message: "Plan name cannot be empty."
                });
            }

            const duplicatePlan = await SubscriptionPlan.findOne({
                name: updates.name,
                _id: { $ne: id }
            });

            if (duplicatePlan) {
                return res.status(409).json({
                    success: false,
                    message: "Another subscription plan already uses this name."
                });
            }
        }

        if (updates.price !== undefined) {
            const price = Number(updates.price);

            if (!Number.isFinite(price) || price < 0) {
                return res.status(400).json({
                    success: false,
                    message: "Plan price must be a valid non-negative number."
                });
            }

            updates.price = price;
        }

        if (updates.durationMonths !== undefined) {
            const duration = Number(updates.durationMonths);

            if (
                !Number.isInteger(duration) ||
                duration < 0 ||
                duration > 12
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Duration must be between 0 and 12 months."
                });
            }

            updates.durationMonths = duration;
        }

        if (updates.trialDays !== undefined) {
            const days = Number(updates.trialDays);

            if (!Number.isInteger(days) || days < 0) {
                return res.status(400).json({
                    success: false,
                    message: "Trial days must be a non-negative integer."
                });
            }

            updates.trialDays = days;
        }

        if (updates.maxUsers !== undefined) {
            const users = Number(updates.maxUsers);

            if (!Number.isInteger(users) || users < 0) {
                return res.status(400).json({
                    success: false,
                    message: "Maximum users must be a non-negative integer."
                });
            }

            updates.maxUsers = users;
        }

        if (
            updates.features !== undefined &&
            !Array.isArray(updates.features)
        ) {
            return res.status(400).json({
                success: false,
                message: "Features must be an array."
            });
        }

        if (updates.currency !== undefined) {
            updates.currency = String(updates.currency)
                .trim()
                .toUpperCase();
        }

        Object.assign(plan, updates);

        await plan.save();

        res.status(200).json({
            success: true,
            message: "Subscription plan updated successfully.",
            plan
        });
    }
);

// @desc    Delete subscription plan
// @route   DELETE /api/super-admin/subscriptions/plans/:id
// @access  Super Admin
export const deleteSubscriptionPlan = asyncHandler(
    async (req, res) => {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid subscription plan ID."
            });
        }

        const plan = await SubscriptionPlan.findById(id);

        if (!plan) {
            return res.status(404).json({
                success: false,
                message: "Subscription plan not found."
            });
        }

        const existingSubscription = await Subscription.findOne({
            plan: id
        });

        if (existingSubscription) {
            return res.status(400).json({
                success: false,
                message:
                    "This plan is already used by a subscription. Deactivate it instead of deleting."
            });
        }

        await SubscriptionPlan.findByIdAndDelete(id);

        res.status(200).json({
            success: true,
            message: "Subscription plan deleted successfully."
        });
    }
);
