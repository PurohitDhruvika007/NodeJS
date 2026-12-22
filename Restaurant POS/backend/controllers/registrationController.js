
import asyncHandler from "express-async-handler";
import mongoose from "mongoose";

import User from "../models/User.js";
import Restaurant from "../models/Restaurant.js";
import RestaurantSettings from "../models/RestaurantSettings.js";
import Subscription from "../models/Subscription.js";
import SubscriptionPlan from "../models/SubscriptionPlan.js";

import generateToken from "../utils/generateToken.js";

const registerRestaurant = asyncHandler(async (req, res) => {
    const {
        restaurantName,
        ownerName,
        email,
        phone,
        password,
        address,
        city = "",
        state = "",
        pincode = "",
        planId
    } = req.body;

    const normalizedEmail = email?.trim().toLowerCase();
    const normalizedPhone = phone?.trim();

    // Required field validation
    if (
        !restaurantName?.trim() ||
        !ownerName?.trim() ||
        !normalizedEmail ||
        !normalizedPhone ||
        !password ||
        !address?.trim() ||
        !planId
    ) {
        res.status(400);
        throw new Error("Please fill all required registration fields.");
    }

    if (
        restaurantName.trim().length < 2 ||
        ownerName.trim().length < 2
    ) {
        res.status(400);
        throw new Error("Restaurant name and owner name must contain at least 2 characters.");
    }

    if (restaurantName.trim().length > 100) {
        res.status(400);
        throw new Error("Restaurant name cannot exceed 100 characters.");
    }

    if (ownerName.trim().length > 100) {
        res.status(400);
        throw new Error("Owner name cannot exceed 100 characters.");
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
        res.status(400);
        throw new Error("Please enter a valid email address.");
    }

    if (!/^[0-9]{10}$/.test(normalizedPhone)) {
        res.status(400);
        throw new Error("Phone number must contain exactly 10 digits.");
    }

    if (password.length < 8) {
        res.status(400);
        throw new Error("Password must contain at least 8 characters.");
    }

    if (address.trim().length > 500) {
        res.status(400);
        throw new Error("Address cannot exceed 500 characters.");
    }

    if (
        city.trim().length > 100 ||
        state.trim().length > 100 ||
        pincode.trim().length > 10
    ) {
        res.status(400);
        throw new Error("Please enter valid city, state and pincode details.");
    }

    if (!mongoose.Types.ObjectId.isValid(planId)) {
        res.status(400);
        throw new Error("Invalid subscription plan.");
    }

    // Verify selected active paid plan
    const plan = await SubscriptionPlan.findOne({
        _id: planId,
        isActive: true,
        isTrialPlan: false,
        durationMonths: { $in: [3, 6, 12] }
    });

    if (!plan) {
        res.status(404);
        throw new Error("Selected subscription plan is unavailable.");
    }

    // Check existing accounts
    const existingUser = await User.findOne({
        email: normalizedEmail
    });

    if (existingUser) {
        res.status(409);
        throw new Error("This email is already registered.");
    }

    const existingRestaurant = await Restaurant.findOne({
        email: normalizedEmail
    });

    if (existingRestaurant) {
        res.status(409);
        throw new Error("A restaurant is already registered with this email.");
    }

    const session = await mongoose.startSession();

    let createdUser = null;
    let trialStartDate = null;
    let trialEndDate = null;

    try {
        await session.withTransaction(async () => {
            // 1. Create restaurant
            const [restaurant] = await Restaurant.create(
                [{
                    restaurantName: restaurantName.trim(),
                    ownerName: ownerName.trim(),
                    email: normalizedEmail,
                    phone: normalizedPhone,
                    address: address.trim(),
                    city: city.trim(),
                    state: state.trim(),
                    country: "India",
                    pincode: pincode.trim(),
                    status: "Active",
                    isActive: true,
                    registrationDate: new Date()
                }],
                { session }
            );

            // 2. Create Manager account
            const [manager] = await User.create(
                [{
                    name: ownerName.trim(),
                    email: normalizedEmail,
                    phone: normalizedPhone,
                    password,
                    role: "Manager",
                    isActive: true,
                    restaurant: restaurant._id
                }],
                { session }
            );

            // 3. Start 14-day trial after registration
            trialStartDate = new Date();

            trialEndDate = new Date(
                trialStartDate.getTime() +
                14 * 24 * 60 * 60 * 1000
            );

            // 4. Create subscription
            const [subscription] = await Subscription.create(
                [{
                    restaurant: restaurant._id,
                    plan: plan._id,
                    startDate: trialStartDate,
                    endDate: trialEndDate,
                    status: "Trial",
                    amount: plan.price,
                    currency: plan.currency || "INR",
                    paymentStatus: "Not Required",
                    autoRenew: false
                }],
                { session }
            );

            // 5. Link subscription to restaurant
            restaurant.trialStartDate = trialStartDate;
            restaurant.trialEndDate = trialEndDate;
            restaurant.currentSubscription = subscription._id;

            await restaurant.save({ session });

            // 6. Create restaurant-specific POS settings
            await RestaurantSettings.create(
                [{
                    restaurant: restaurant._id,
                    name: restaurant.restaurantName,
                    address: restaurant.address,
                    phone: restaurant.phone,
                    email: restaurant.email,
                    logo: "",
                    gstin: "",
                    openTime: "09:00",
                    closeTime: "22:00",
                    operatingDays: [
                        "Monday",
                        "Tuesday",
                        "Wednesday",
                        "Thursday",
                        "Friday",
                        "Saturday",
                        "Sunday"
                    ],
                    timezone: "Asia/Kolkata",
                    superAdminRestaurantId: restaurant._id
                }],
                { session }
            );

            createdUser = manager;
        });
    } finally {
        await session.endSession();
    }

    if (!createdUser) {
        res.status(500);
        throw new Error("Restaurant registration could not be completed.");
    }

    // 7. Login newly registered Manager
    generateToken(res, createdUser._id);

    return res.status(201).json({
        success: true,
        message: "Restaurant registered successfully. Your 14-day free trial has started.",

        user: {
            id: createdUser._id,
            name: createdUser.name,
            email: createdUser.email,
            phone: createdUser.phone,
            role: createdUser.role,
            restaurant: createdUser.restaurant
        },

        trial: {
            startDate: trialStartDate,
            endDate: trialEndDate,
            durationDays: 14
        },

        selectedPlan: {
            id: plan._id,
            name: plan.name,
            price: plan.price,
            currency: plan.currency,
            durationMonths: plan.durationMonths
        }
    });
});

export default registerRestaurant;
