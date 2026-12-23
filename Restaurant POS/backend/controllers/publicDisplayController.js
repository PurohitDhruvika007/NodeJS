
import asyncHandler from "express-async-handler";
import mongoose from "mongoose";

import Order from "../models/Order.js";

// --------------------------------------------------
// GET RESTAURANT ID
// --------------------------------------------------

const getRestaurantId = (req) => {
    const restaurantId =
        req.restaurant?._id ||
        req.restaurant ||
        req.user?.restaurant?._id ||
        req.user?.restaurant;

    if (
        !restaurantId ||
        !mongoose.Types.ObjectId.isValid(restaurantId)
    ) {
        return null;
    }

    return restaurantId;
};

// --------------------------------------------------
// GET PUBLIC DISPLAY ORDERS
// --------------------------------------------------

export const getPublicDisplayOrders = asyncHandler(async (req, res) => {
    const restaurantId = getRestaurantId(req);

    if (!restaurantId) {
        return res.status(200).json({
            success: true,
            count: 0,
            orders: []
        });
    }

    const orders = await Order.find({
        restaurant: restaurantId,
        status: {
            $in: ["Pending", "Preparing", "Ready"]
        }
    })
        .select("orderId status table createdAt")
        .populate("table", "tableNumber name")
        .sort({ createdAt: 1 });

    res.status(200).json({
        success: true,
        count: orders.length,
        orders
    });
});
