
import asyncHandler from "express-async-handler";

import User from "../models/User.js";
import Restaurant from "../models/Restaurant.js";
import generateToken from "../utils/generateToken.js";

import {
    checkRestaurantSubscription
} from "../middleware/authMiddleware.js";

// ======================================================
// BUILD USER RESPONSE
// ======================================================

const buildUserResponse = async (user) => {
    const userData = {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        restaurant: user.restaurant || null
    };

    if (!user.restaurant) {
        return {
            user: userData,
            subscriptionAccess: {
                allowed: false,
                code: "RESTAURANT_NOT_LINKED",
                message: "Your account is not linked to a restaurant."
            }
        };
    }

    const restaurant = await Restaurant.findById(user.restaurant)
        .select("_id restaurantName status isActive currentSubscription");

    if (!restaurant) {
        return {
            user: userData,
            restaurant: null,
            subscriptionAccess: {
                allowed: false,
                code: "RESTAURANT_NOT_FOUND",
                message: "Your restaurant account was not found."
            }
        };
    }

    const restaurantData = {
        id: restaurant._id,
        restaurantName: restaurant.restaurantName,
        status: restaurant.status,
        isActive: restaurant.isActive
    };

    if (
        !restaurant.isActive ||
        ["Suspended", "Inactive"].includes(restaurant.status) ||
        restaurant.status !== "Active"
    ) {
        return {
            user: userData,
            restaurant: restaurantData,
            subscriptionAccess: {
                allowed: false,
                code: "RESTAURANT_INACTIVE",
                message: "Your restaurant account is inactive or suspended."
            }
        };
    }

    const subscriptionResult =
        await checkRestaurantSubscription(restaurant);

    return {
        user: userData,
        restaurant: restaurantData,
        subscriptionAccess: {
            allowed: subscriptionResult.success,
            code: subscriptionResult.code,
            message: subscriptionResult.message,
            subscriptionStatus:
                subscriptionResult.subscriptionStatus || null,
            subscriptionId:
                subscriptionResult.subscriptionId || null,
            endDate: subscriptionResult.endDate || null
        }
    };
};

// ======================================================
// LOGIN
// ======================================================

export const loginUser = asyncHandler(async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        res.status(400);
        throw new Error("Please enter email and password");
    }

    const user = await User.findOne({
        email: email.trim().toLowerCase()
    }).select("+password");

    if (!user || !(await user.comparePassword(password))) {
        res.status(401);
        throw new Error("Invalid email or password");
    }

    if (!user.isActive) {
        res.status(403);
        throw new Error("Your account has been deactivated");
    }

    const allowedRoles = ["Manager", "Employee", "Kitchen"];

    if (!allowedRoles.includes(user.role)) {
        res.status(403);
        throw new Error("Your account role is not authorized");
    }

    if (!user.restaurant) {
        res.status(403);
        throw new Error("Your account is not linked to a restaurant");
    }

    const restaurant = await Restaurant.findById(user.restaurant)
        .select("_id restaurantName status isActive currentSubscription");

    if (!restaurant) {
        res.status(403);
        throw new Error("Your restaurant account was not found");
    }

    if (
        !restaurant.isActive ||
        ["Suspended", "Inactive"].includes(restaurant.status)
    ) {
        res.status(403);
        throw new Error("Your restaurant account is inactive or suspended");
    }

    if (restaurant.status !== "Active") {
        res.status(403);
        throw new Error("Your restaurant account is not active");
    }

    // Check subscription access.
    const subscriptionResult =
        await checkRestaurantSubscription(restaurant);

    // Manager can log in to renew an expired or missing subscription.
    // Employee and Kitchen must have an active subscription.
    const managerRenewalAllowedCodes = [
        "SUBSCRIPTION_EXPIRED",
        "SUBSCRIPTION_NOT_FOUND",
        "SUBSCRIPTION_INACTIVE",
        "INVALID_SUBSCRIPTION_DATE"
    ];

    const canManagerAccessRenewal =
        user.role === "Manager" &&
        managerRenewalAllowedCodes.includes(subscriptionResult.code);

    if (
        !subscriptionResult.success &&
        !canManagerAccessRenewal
    ) {
        res.status(403);

        return res.json({
            success: false,
            code: subscriptionResult.code,
            message: subscriptionResult.message,
            subscriptionStatus:
                subscriptionResult.subscriptionStatus || null,
            subscriptionId:
                subscriptionResult.subscriptionId || null,
            endDate: subscriptionResult.endDate || null
        });
    }

    // Generate login token.
    generateToken(res, user._id);

    const responseData = await buildUserResponse(user);

    return res.status(200).json({
        success: true,
        message: subscriptionResult.success
            ? "Login successful"
            : "Login successful. Please renew your subscription to continue.",
        ...responseData
    });
});

// ======================================================
// LOGOUT
// ======================================================

export const logoutUser = asyncHandler(async (req, res) => {
    res.cookie("token", "", {
        httpOnly: true,
        expires: new Date(0),
        secure: process.env.NODE_ENV === "production",
        sameSite: process.env.NODE_ENV === "production" ? "none" : "lax"
    });

    res.status(200).json({
        success: true,
        message: "Logout successful"
    });
});

// ======================================================
// GET LOGGED-IN USER
// ======================================================

export const getMe = asyncHandler(async (req, res) => {
    if (!req.user) {
        return res.status(200).json({
            success: true,
            user: null
        });
    }

    const responseData = await buildUserResponse(req.user);

    return res.status(200).json({
        success: true,
        ...responseData
    });
});

// ======================================================
// CHANGE PASSWORD
// ======================================================

export const changePassword = asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
        res.status(400);
        throw new Error("Please enter current and new password");
    }

    if (
        typeof newPassword !== "string" ||
        newPassword.length < 8
    ) {
        res.status(400);
        throw new Error("New password must contain at least 8 characters");
    }

    const user = await User.findById(req.user._id)
        .select("+password");

    if (!user) {
        res.status(404);
        throw new Error("User not found");
    }

    if (!user.restaurant) {
        res.status(403);
        throw new Error("Your account is not linked to a restaurant");
    }

    const isMatch = await user.comparePassword(currentPassword);

    if (!isMatch) {
        res.status(400);
        throw new Error("Current password is incorrect");
    }

    user.password = newPassword;
    await user.save();

    generateToken(res, user._id);

    res.status(200).json({
        success: true,
        message: "Password changed successfully"
    });
});
