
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

    if (!restaurantId || !mongoose.isValidObjectId(restaurantId)) {
        const error = new Error("Restaurant account not found.");
        error.statusCode = 400;
        throw error;
    }

    return restaurantId;
};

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

// --------------------------------------------------
// SUBMIT RESTAURANT SUBSCRIPTION PAYMENT
// POST /api/subscription-payments
// MANAGER
// --------------------------------------------------

export const submitRestaurantSubscriptionPayment = asyncHandler(
    async (req, res) => {
        const restaurantId = getRestaurantId(req);

        const {
            planId,
            paymentMethod,
            transactionId,
            notes = ""
        } = req.body;

        if (!mongoose.isValidObjectId(planId)) {
            return res.status(400).json({
                success: false,
                message: "Please select a valid subscription plan."
            });
        }

        const allowedPaymentMethods = [
            "UPI",
            "Card",
            "Net Banking",
            "Cash",
            "Other"
        ];

        if (!allowedPaymentMethods.includes(paymentMethod)) {
            return res.status(400).json({
                success: false,
                message: "Invalid payment method."
            });
        }

        if (
            typeof transactionId !== "string" ||
            !transactionId.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Transaction ID is required."
            });
        }

        if (transactionId.trim().length > 100) {
            return res.status(400).json({
                success: false,
                message: "Transaction ID cannot exceed 100 characters."
            });
        }

        if (
            typeof notes !== "string" ||
            notes.length > 500
        ) {
            return res.status(400).json({
                success: false,
                message: "Notes cannot exceed 500 characters."
            });
        }

        const restaurant = await Restaurant.findById(restaurantId);

        if (!restaurant) {
            return res.status(404).json({
                success: false,
                message: "Restaurant not found."
            });
        }

        if (
            restaurant.status === "Suspended" ||
            restaurant.status === "Inactive" ||
            restaurant.isActive === false
        ) {
            return res.status(403).json({
                success: false,
                message: "This restaurant account is restricted. Please contact the administrator."
            });
        }

        const plan = await SubscriptionPlan.findOne({
            _id: planId,
            isActive: true,
            isTrialPlan: false
        });

        if (!plan) {
            return res.status(404).json({
                success: false,
                message: "Selected subscription plan is unavailable."
            });
        }

        const durationMonths = Number(plan.durationMonths);

        if (![3, 6, 12].includes(durationMonths)) {
            return res.status(400).json({
                success: false,
                message: "Only 3, 6 or 12 month subscription plans are supported."
            });
        }

        const amount = Number(plan.price);

        if (!Number.isFinite(amount) || amount <= 0) {
            return res.status(400).json({
                success: false,
                message: "Selected plan has an invalid price."
            });
        }

        let currentSubscription = null;

        if (restaurant.currentSubscription) {
            currentSubscription = await Subscription.findOne({
                _id: restaurant.currentSubscription,
                restaurant: restaurant._id
            });
        }

        if (!currentSubscription) {
            currentSubscription = await Subscription.findOne({
                restaurant: restaurant._id
            }).sort({ createdAt: -1 });
        }

        const now = new Date();

        if (currentSubscription) {
            if (
                currentSubscription.status === "Suspended" ||
                currentSubscription.status === "Cancelled"
            ) {
                return res.status(403).json({
                    success: false,
                    message: "This subscription is restricted. Please contact the administrator."
                });
            }

            const currentEndDate = new Date(
                currentSubscription.endDate
            );

            const hasExpired =
                currentSubscription.status === "Expired" ||
                !Number.isNaN(currentEndDate.getTime()) &&
                currentEndDate <= now;

            if (
                ["Trial", "Active"].includes(currentSubscription.status) &&
                !hasExpired
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Your current subscription is still active. Renewal will be available after expiry."
                });
            }

            if (hasExpired && currentSubscription.status !== "Expired") {
                currentSubscription.status = "Expired";
                await currentSubscription.save();
            }
        }

        // Do not create another renewal while a payment
        // is already waiting for Super Admin verification.
        const existingPendingPayment = await SubscriptionPayment.findOne({
            restaurant: restaurant._id,
            status: "Pending"
        });

        if (existingPendingPayment) {
            return res.status(409).json({
                success: false,
                message: "A subscription payment is already pending verification. Please wait for the administrator."
            });
        }

        // Create a NEW subscription record for this renewal.
        // Previous subscriptions remain in history.
        const startDate = now;
        const endDate = calculateEndDate(
            startDate,
            durationMonths
        );

        const newSubscription = await Subscription.create({
            restaurant: restaurant._id,
            plan: plan._id,
            startDate,
            endDate,
            status: "Pending",
            amount,
            currency: plan.currency || "INR",
            paymentStatus: "Pending",
            autoRenew: false,
            createdBy: null
        });

        let payment;

        try {
            payment = await SubscriptionPayment.create({
                paymentId: `SUBPAY-${crypto.randomUUID()}`,
                restaurant: restaurant._id,
                subscription: newSubscription._id,
                plan: plan._id,
                amount,
                currency: plan.currency || "INR",
                paymentMethod,
                transactionId: transactionId.trim(),
                paymentGateway: "",
                status: "Pending",
                paidAt: null,
                notes: notes.trim(),
                createdBy: null
            });
        } catch (error) {
            await Subscription.findByIdAndDelete(
                newSubscription._id
            );
            throw error;
        }

        // Point the restaurant to the new pending subscription.
        // The subscription middleware must continue blocking POS
        // until Super Admin verifies payment and activates it.
        restaurant.currentSubscription = newSubscription._id;

        await restaurant.save();

        const populatedPayment = await SubscriptionPayment.findById(
            payment._id
        )
            .populate(
                "restaurant",
                "restaurantName ownerName email phone"
            )
            .populate("subscription")
            .populate(
                "plan",
                "name description durationMonths price currency features"
            );

        return res.status(201).json({
            success: true,
            message: "Payment submitted successfully. Your new subscription is pending Super Admin verification.",
            payment: populatedPayment,
            subscription: await Subscription.findById(
                newSubscription._id
            ).populate("plan")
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

        return res.status(200).json({
            success: true,
            count: payments.length,
            payments
        });
    }
);
