
import jwt from "jsonwebtoken";
import asyncHandler from "express-async-handler";

import User from "../models/User.js";
import Restaurant from "../models/Restaurant.js";
import Subscription from "../models/Subscription.js";

// --------------------------------------------------
// GET AUTHENTICATION TOKEN
// --------------------------------------------------

const getToken = (req) => {
    return (
        req.cookies?.token ||
        (
            req.headers.authorization?.startsWith("Bearer ")
                ? req.headers.authorization.slice(7).trim()
                : null
        )
    );
};

// --------------------------------------------------
// AUTHENTICATE USER
// --------------------------------------------------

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

// --------------------------------------------------
// NORMAL ACCOUNT PROTECTION
// --------------------------------------------------

export const protectAccount = asyncHandler(
    async (req, res, next) => {
        await authenticateUser(req, res);
        next();
    }
);

// --------------------------------------------------
// CHECK RESTAURANT SUBSCRIPTION
// --------------------------------------------------

const checkRestaurantSubscription = async (restaurant) => {
    const now = new Date();

    let subscription = restaurant.currentSubscription;

    // Verify that the linked subscription belongs to this restaurant.
    if (
        subscription &&
        subscription.restaurant?.toString() !==
        restaurant._id.toString()
    ) {
        subscription = null;
    }

    // If currentSubscription is missing or invalid,
    // search for the latest valid subscription.
    if (
        !subscription ||
        !["Trial", "Active"].includes(subscription.status) ||
        new Date(subscription.endDate) <= now
    ) {
        const latestActiveSubscription = await Subscription.findOne({
            restaurant: restaurant._id,
            status: {
                $in: ["Trial", "Active"]
            },
            endDate: {
                $gt: now
            }
        })
            .sort({
                createdAt: -1
            });

        if (latestActiveSubscription) {
            subscription = latestActiveSubscription;

            // Repair the restaurant's subscription reference.
            if (
                restaurant.currentSubscription?.toString() !==
                subscription._id.toString()
            ) {
                restaurant.currentSubscription = subscription._id;
                await restaurant.save();
            }
        }
    }

    // No active subscription found.
    if (!subscription) {
        const latestSubscription = await Subscription.findOne({
            restaurant: restaurant._id
        }).sort({
            createdAt: -1
        });

        if (!latestSubscription) {
            return {
                success: false,
                code: "SUBSCRIPTION_NOT_FOUND",
                message: "No subscription found for this restaurant."
            };
        }

        subscription = latestSubscription;
    }

    const endDate = new Date(subscription.endDate);

    if (
        !subscription.endDate ||
        Number.isNaN(endDate.getTime()) ||
        endDate <= now
    ) {
        if (
            ["Trial", "Active"].includes(subscription.status)
        ) {
            subscription.status = "Expired";
            await subscription.save();
        }

        return {
            success: false,
            code: "SUBSCRIPTION_EXPIRED",
            message: "Your subscription has expired. Please complete payment to continue.",
            subscriptionStatus: subscription.status,
            endDate: subscription.endDate
        };
    }

    if (!["Trial", "Active"].includes(subscription.status)) {
        return {
            success: false,
            code: "SUBSCRIPTION_INACTIVE",
            message: "Your subscription is not active. Please contact the administrator.",
            subscriptionStatus: subscription.status,
            endDate: subscription.endDate
        };
    }

    return {
        success: true,
        subscription
    };
};

// --------------------------------------------------
// PROTECT POS ROUTES
// --------------------------------------------------

const protect = asyncHandler(async (req, res, next) => {
    await authenticateUser(req, res);

    const user = req.user;

    // Preserve existing legacy account behaviour.
    if (!user.restaurant) {
        return next();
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

    const subscriptionResult =
        await checkRestaurantSubscription(restaurant);

    if (!subscriptionResult.success) {
        return res.status(403).json({
            success: false,
            ...subscriptionResult,
            restaurantId: restaurant._id
        });
    }

    // Keep the authenticated tenant context available.
    req.restaurant = restaurant;

    next();
});

// --------------------------------------------------
// OPTIONAL AUTHENTICATION
// --------------------------------------------------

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
            // Invalid optional tokens do not block public routes.
        }

        next();
    }
);

// --------------------------------------------------
// DEFAULT EXPORT
// --------------------------------------------------

export default protect;
