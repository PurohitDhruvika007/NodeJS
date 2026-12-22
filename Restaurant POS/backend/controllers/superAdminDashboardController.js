
import asyncHandler from "express-async-handler";

import Restaurant from "../models/Restaurant.js";
import Subscription from "../models/Subscription.js";
import SubscriptionPayment from "../models/SubscriptionPayment.js";

export const getSuperAdminDashboard = asyncHandler(
    async (req, res) => {
        const now = new Date();

        const [
            totalRestaurants,
            activeRestaurants,
            suspendedRestaurants,
            inactiveRestaurants,
            activeSubscriptions,
            trialSubscriptions,
            expiredSubscriptions,
            totalRevenue,
            recentPayments,
            recentRestaurants,
            recentSubscriptions
        ] = await Promise.all([
            // Restaurant Statistics
            Restaurant.countDocuments(),

            Restaurant.countDocuments({
                status: "Active",
                isActive: true
            }),

            Restaurant.countDocuments({
                status: "Suspended"
            }),

            Restaurant.countDocuments({
                status: "Inactive"
            }),

            // Subscription Statistics
            Subscription.countDocuments({
                status: "Active",
                endDate: { $gte: now }
            }),

            Subscription.countDocuments({
                status: "Trial",
                endDate: { $gte: now }
            }),

            Subscription.countDocuments({
                $or: [
                    { status: "Expired" },
                    {
                        status: {
                            $in: ["Active", "Trial"]
                        },
                        endDate: { $lt: now }
                    }
                ]
            }),

            // Total Revenue
            SubscriptionPayment.aggregate([
                {
                    $match: {
                        status: "Success"
                    }
                },
                {
                    $group: {
                        _id: null,
                        total: { $sum: "$amount" }
                    }
                }
            ]),

            // Recent Payments
            SubscriptionPayment.find()
                .populate("restaurant", "restaurantName email")
                .populate("plan", "name")
                .sort({ createdAt: -1 })
                .limit(5)
                .lean(),

            // Recent Restaurants
            Restaurant.find()
                .sort({ createdAt: -1 })
                .limit(5)
                .lean(),

            // Recent Subscriptions
            Subscription.find()
                .populate("restaurant", "restaurantName email")
                .populate("plan", "name")
                .sort({ createdAt: -1 })
                .limit(5)
                .lean()
        ]);

        res.status(200).json({
            success: true,
            dashboard: {
                totalRestaurants,
                activeRestaurants,
                suspendedRestaurants,
                inactiveRestaurants,
                activeSubscriptions,
                trialSubscriptions,
                expiredSubscriptions,
                totalRevenue: totalRevenue[0]?.total || 0,
                recentPayments,
                recentRestaurants,
                recentSubscriptions
            }
        });
    }
);
