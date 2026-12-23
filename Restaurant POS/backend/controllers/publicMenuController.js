
import asyncHandler from "express-async-handler";
import mongoose from "mongoose";

import Dish from "../models/Dish.js";
import Table from "../models/Table.js";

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
// GET PUBLIC MENU
// --------------------------------------------------

export const getPublicMenu = asyncHandler(async (req, res) => {
    const restaurantId = getRestaurantId(req);

    if (!restaurantId) {
        return res.status(200).json({
            success: true,
            count: 0,
            dishes: []
        });
    }

    const dishes = await Dish.find({
        restaurant: restaurantId,
        isAvailable: true
    })
        .populate("category", "name")
        .select("name category description price gstRate image isAvailable")
        .sort({ name: 1 })
        .lean();

    return res.status(200).json({
        success: true,
        count: dishes.length,
        dishes
    });
});

// --------------------------------------------------
// GET PUBLIC TABLES
// --------------------------------------------------

export const getPublicTables = asyncHandler(async (req, res) => {
    const restaurantId = getRestaurantId(req);

    if (!restaurantId) {
        return res.status(200).json({
            success: true,
            count: 0,
            tables: []
        });
    }

    const tables = await Table.find({
        restaurant: restaurantId,
        isActive: true,
        status: "Available"
    })
        .select("tableNumber name capacity section status")
        .sort({ tableNumber: 1 })
        .lean();

    return res.status(200).json({
        success: true,
        count: tables.length,
        tables
    });
});
