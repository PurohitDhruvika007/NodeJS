
import jwt from "jsonwebtoken";
import asyncHandler from "express-async-handler";
import User from "../models/User.js";
import Restaurant from "../models/Restaurant.js";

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

    if (!decoded || typeof decoded !== "object" || !decoded.id) {
        res.status(401);
        throw new Error("Invalid authentication token.");
    }

    const user = await User.findById(decoded.id).select("-password");

    if (!user || !user.isActive) {
        res.status(401);
        throw new Error("Account not found or deactivated.");
    }

    req.user = user;
};

export const protectAccount = asyncHandler(async (req, res, next) => {
    await authenticateUser(req, res);
    next();
});

const protect = asyncHandler(async (req, res, next) => {
    await authenticateUser(req, res);

    const user = req.user;

    // Legacy users without restaurant ID retain existing access.
    if (user.restaurant) {
        const restaurant = await Restaurant.findById(user.restaurant)
            .populate("currentSubscription");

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

        const subscription = restaurant.currentSubscription;

        if (!subscription) {
            return res.status(403).json({
                success: false,
                code: "SUBSCRIPTION_NOT_FOUND",
                message: "No active subscription found."
            });
        }

        const now = new Date();
        const endDate = new Date(subscription.endDate);

        if (
            ["Trial", "Active"].includes(subscription.status) &&
            endDate <= now
        ) {
            subscription.status = "Expired";
            await subscription.save();
        }

        if (
            !["Trial", "Active"].includes(subscription.status) ||
            endDate <= now
        ) {
            return res.status(403).json({
                success: false,
                code: "SUBSCRIPTION_EXPIRED",
                message: "Your subscription has expired. Please complete payment to continue.",
                subscriptionStatus: subscription.status,
                endDate: subscription.endDate,
                restaurantId: restaurant._id
            });
        }
    }

    next();
});

export const optionalProtect = asyncHandler(async (req, res, next) => {
    const token = getToken(req);

    if (!token || !process.env.JWT_SECRET) {
        return next();
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        if (decoded && typeof decoded === "object" && decoded.id) {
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
});

export default protect;
