
import asyncHandler from "express-async-handler";
import mongoose from "mongoose";
import Restaurant from "../models/Restaurant.js";

const publicRestaurant = asyncHandler(async (req, res, next) => {
    const restaurantId =
        req.query.restaurantId ||
        req.headers["x-restaurant-id"];

    if (
        !restaurantId ||
        !mongoose.Types.ObjectId.isValid(restaurantId)
    ) {
        return res.status(400).json({
            success: false,
            message: "Valid restaurantId is required."
        });
    }

    const restaurant = await Restaurant.findOne({
        _id: restaurantId,
        isActive: true,
        status: "Active"
    }).select("_id restaurantName status isActive");

    if (!restaurant) {
        return res.status(404).json({
            success: false,
            message: "Restaurant not found or currently unavailable."
        });
    }

    req.restaurant = restaurant;

    next();
});

export default publicRestaurant;
