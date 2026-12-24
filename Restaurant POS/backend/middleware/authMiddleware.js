
import jwt from "jsonwebtoken";
import asyncHandler from "express-async-handler";

import User from "../models/User.js";
import Restaurant from "../models/Restaurant.js";
import Subscription from "../models/Subscription.js";

// ======================================================
// GET AUTH TOKEN
// ======================================================

const getToken = (req) => {
    const bearerToken = req.headers.authorization?.startsWith("Bearer ")
        ? req.headers.authorization.slice(7).trim()
        : null;

    return req.cookies?.token || bearerToken || null;
};

// ======================================================
// AUTHENTICATE USER
// ======================================================

const authenticateUser = async (req, res) => {
    const token = getToken(req);

    if (!token) {
        res.status(401);
        throw new Error("Not authorized. Please login.");
    }

    if (!process.env.JWT_SECRET) {
        res.status(500);
        throw new Error("Authentication configuration error.");
    }

    let decoded;

    try {
        decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
        res.status(401);
        throw new Error("Invalid or expired token. Please login again.");
    }

    if (
        !decoded ||
        typeof decoded !== "object" ||
        !decoded.id
    ) {
        res.status(401);
        throw new Error("Invalid authentication token.");
    }

    const user = await User.findById(decoded.id)
        .select("-password");

    if (!user || !user.isActive) {
        res.status(401);
        throw new Error("Account not found or deactivated.");
    }

    req.user = user;
};

// ======================================================
// ACCOUNT AUTHENTICATION
// Use for login-independent account actions such as
// subscription renewal and payment routes.
// ======================================================

export const protectAccount = asyncHandler(
    async (req, res, next) => {
        await authenticateUser(req, res);
        return next();
    }
);

// ======================================================
// GET CURRENT RESTAURANT SUBSCRIPTION
// ======================================================

const getCurrentSubscription = async (restaurant) => {
    if (!restaurant?._id) {
        return null;
    }

    const restaurantId = restaurant._id;

    // currentSubscription is an ObjectId reference.
    // It is NOT assumed to be a populated subscription document.
    let subscription = null;

    const currentSubscriptionId =
        restaurant.currentSubscription?._id ||
        restaurant.currentSubscription;

    if (currentSubscriptionId) {
        subscription = await Subscription.findOne({
            _id: currentSubscriptionId,
            restaurant: restaurantId
        });
    }

    const now = new Date();

    const isValidSubscription = (item) => {
        if (!item || !["Trial", "Active"].includes(item.status)) {
            return false;
        }

        const endDate = new Date(item.endDate);

        return (
            !Number.isNaN(endDate.getTime()) &&
            endDate > now
        );
    };

    // Keep the current subscription if it is valid.
    if (isValidSubscription(subscription)) {
        return subscription;
    }

    // If the current reference is missing, invalid, or expired,
    // look for the latest valid subscription of this restaurant.
    const latestValidSubscription = await Subscription.findOne({
        restaurant: restaurantId,
        status: {
            $in: ["Trial", "Active"]
        },
        endDate: {
            $gt: now
        }
    }).sort({
        createdAt: -1
    });

    if (latestValidSubscription) {
        // Repair the reference only when a different valid
        // subscription is found.
        if (
            restaurant.currentSubscription?.toString() !==
            latestValidSubscription._id.toString()
        ) {
            restaurant.currentSubscription =
                latestValidSubscription._id;

            await restaurant.save();
        }

        return latestValidSubscription;
    }

    // No valid subscription: return the latest record
    // so the caller can identify the exact failure status.
    return await Subscription.findOne({
        restaurant: restaurantId
    }).sort({
        createdAt: -1
    });
};

// ======================================================
// CHECK RESTAURANT SUBSCRIPTION STATUS
// ======================================================

export const checkRestaurantSubscription = async (restaurant) => {
    if (!restaurant?._id) {
        return {
            success: false,
            code: "RESTAURANT_NOT_FOUND",
            message: "Restaurant account not found."
        };
    }

    const subscription = await getCurrentSubscription(restaurant);

    if (!subscription) {
        return {
            success: false,
            code: "SUBSCRIPTION_NOT_FOUND",
            message: "No subscription found for this restaurant."
        };
    }

    const now = new Date();
    const endDate = new Date(subscription.endDate);

    if (
        !subscription.endDate ||
        Number.isNaN(endDate.getTime())
    ) {
        return {
            success: false,
            code: "INVALID_SUBSCRIPTION_DATE",
            message: "Subscription end date is invalid.",
            subscriptionStatus: subscription.status,
            subscriptionId: subscription._id
        };
    }

    // Expired subscription
    if (endDate <= now) {
        if (["Trial", "Active"].includes(subscription.status)) {
            subscription.status = "Expired";
            await subscription.save();
        }

        return {
            success: false,
            code: "SUBSCRIPTION_EXPIRED",
            message: "Your subscription has expired. Please renew your subscription to continue.",
            subscriptionStatus: "Expired",
            subscriptionId: subscription._id,
            endDate: subscription.endDate
        };
    }

    // Suspended, cancelled, pending or other inactive states
    if (!["Trial", "Active"].includes(subscription.status)) {
        return {
            success: false,
            code: "SUBSCRIPTION_INACTIVE",
            message: "Your subscription is not active. Please contact the administrator.",
            subscriptionStatus: subscription.status,
            subscriptionId: subscription._id,
            endDate: subscription.endDate
        };
    }

    return {
        success: true,
        code: "SUBSCRIPTION_ACTIVE",
        message: "Subscription is valid.",
        subscriptionStatus: subscription.status,
        subscriptionId: subscription._id,
        endDate: subscription.endDate,
        subscription
    };
};

// ======================================================
// COMPATIBILITY EXPORT
// Your authController currently imports this name.
// ======================================================

export const getRestaurantSubscriptionStatus =
    checkRestaurantSubscription;

// ======================================================
// PROTECT RESTAURANT POS ROUTES
// ======================================================

const protect = asyncHandler(async (req, res, next) => {
    await authenticateUser(req, res);

    const user = req.user;

    if (!user.restaurant) {
        return res.status(403).json({
            success: false,
            code: "RESTAURANT_NOT_LINKED",
            message: "Your account is not linked to a restaurant."
        });
    }

    const restaurantId =
        user.restaurant._id || user.restaurant;

    const restaurant = await Restaurant.findById(restaurantId);

    if (!restaurant) {
        return res.status(403).json({
            success: false,
            code: "RESTAURANT_NOT_FOUND",
            message: "Restaurant account not found."
        });
    }

    // Block suspended or manually inactive restaurants.
    if (
        !restaurant.isActive ||
        ["Suspended", "Inactive"].includes(restaurant.status)
    ) {
        return res.status(403).json({
            success: false,
            code: "RESTAURANT_INACTIVE",
            message: "Your restaurant account is inactive or suspended."
        });
    }

    if (
        restaurant.status &&
        restaurant.status !== "Active"
    ) {
        return res.status(403).json({
            success: false,
            code: "RESTAURANT_NOT_ACTIVE",
            message: "Your restaurant account is not active."
        });
    }

    // Check subscription before allowing POS access.
    const subscriptionResult =
        await checkRestaurantSubscription(restaurant);

    if (!subscriptionResult.success) {
        return res.status(403).json({
            success: false,
            ...subscriptionResult,
            restaurantId: restaurant._id
        });
    }

    // Attach tenant context for controllers.
    req.restaurant = restaurant;
    req.subscription = subscriptionResult.subscription;

    return next();
});

// ======================================================
// OPTIONAL AUTHENTICATION
// Public menu and public ordering routes can use this.
// Invalid optional tokens must not block public access.
// ======================================================

export const optionalProtect = asyncHandler(
    async (req, res, next) => {
        const token = getToken(req);

        if (!token || !process.env.JWT_SECRET) {
            return next();
        }

        try {
            const decoded = jwt.verify(
                token,
                process.env.JWT_SECRET
            );

            if (
                decoded &&
                typeof decoded === "object" &&
                decoded.id
            ) {
                const user = await User.findById(decoded.id)
                    .select("-password");

                if (user && user.isActive) {
                    req.user = user;
                }
            }
        } catch {
            // Ignore invalid tokens on optional-auth routes.
        }

        return next();
    }
);

// ======================================================
// DEFAULT EXPORT
// ======================================================

export default protect;
