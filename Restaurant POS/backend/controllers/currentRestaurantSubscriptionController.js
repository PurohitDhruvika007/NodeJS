
import asyncHandler from "express-async-handler";
import mongoose from "mongoose";

import Restaurant from "../models/Restaurant.js";
import Subscription from "../models/Subscription.js";

export const getMyCurrentSubscription = asyncHandler(async (req, res) => {
    const restaurantId =
        req.user?.restaurant?._id ||
        req.user?.restaurant;

    if (
        !restaurantId ||
        !mongoose.Types.ObjectId.isValid(restaurantId)
    ) {
        return res.status(404).json({
            success: false,
            message: "Restaurant account not found."
        });
    }

    const restaurant = await Restaurant.findById(restaurantId)
        .populate({
            path: "currentSubscription",
            populate: {
                path: "plan",
                model: "SubscriptionPlan"
            }
        });

    if (!restaurant) {
        return res.status(404).json({
            success: false,
            message: "Restaurant not found."
        });
    }

    let subscription = restaurant.currentSubscription;

    if (!subscription) {
        subscription = await Subscription.findOne({
            restaurant: restaurant._id
        })
            .sort({ createdAt: -1 })
            .populate("plan");
    }

    if (!subscription) {
        return res.status(404).json({
            success: false,
            message: "No subscription found for this restaurant."
        });
    }

    // Verify subscription belongs to the logged-in restaurant.
    const subscriptionRestaurantId =
        subscription.restaurant?._id ||
        subscription.restaurant;

    if (
        !subscriptionRestaurantId ||
        subscriptionRestaurantId.toString() !==
        restaurant._id.toString()
    ) {
        return res.status(403).json({
            success: false,
            message: "Subscription does not belong to this restaurant."
        });
    }

    return res.status(200).json({
        success: true,
        subscription,
        restaurant: {
            _id: restaurant._id,
            restaurantName: restaurant.restaurantName,
            status: restaurant.status,
            isActive: restaurant.isActive
        }
    });
});
