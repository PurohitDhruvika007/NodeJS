
import asyncHandler from "express-async-handler";
import Restaurant from "../models/Restaurant.js";
import Subscription from "../models/Subscription.js";

export const getMyCurrentSubscription = asyncHandler(async (req, res) => {
    const restaurantId = req.user.restaurant;

    if (!restaurantId) {
        res.status(404);
        throw new Error("Restaurant account not found.");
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
        res.status(404);
        throw new Error("Restaurant not found.");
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
        res.status(404);
        throw new Error("No subscription found for this restaurant.");
    }

    res.status(200).json({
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
