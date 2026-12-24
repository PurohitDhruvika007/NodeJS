
import asyncHandler from "express-async-handler";
import mongoose from "mongoose";

import Restaurant from "../models/Restaurant.js";
import Subscription from "../models/Subscription.js";

export const getMyCurrentSubscription = asyncHandler(
    async (req, res) => {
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

        const restaurant = await Restaurant.findById(
            restaurantId
        );

        if (!restaurant) {
            return res.status(404).json({
                success: false,
                message: "Restaurant not found."
            });
        }

        let subscription = null;

        if (restaurant.currentSubscription) {
            subscription = await Subscription.findOne({
                _id: restaurant.currentSubscription,
                restaurant: restaurant._id
            }).populate("plan");
        }

        if (!subscription) {
            subscription = await Subscription.findOne({
                restaurant: restaurant._id
            })
                .sort({ createdAt: -1 })
                .populate("plan");

            if (subscription) {
                restaurant.currentSubscription = subscription._id;
                await restaurant.save();
            }
        }

        if (!subscription) {
            return res.status(404).json({
                success: false,
                message: "No subscription found for this restaurant."
            });
        }

        const now = new Date();
        const endDate = new Date(subscription.endDate);

        if (
            ["Trial", "Active"].includes(subscription.status) &&
            !Number.isNaN(endDate.getTime()) &&
            endDate <= now
        ) {
            subscription.status = "Expired";
            await subscription.save();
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
    }
);
