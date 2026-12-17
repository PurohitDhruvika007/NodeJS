
import asyncHandler from "express-async-handler";

import Dish from "../models/Dish.js";
import Table from "../models/Table.js";

export const getPublicMenu = asyncHandler(async (req, res) => {
    const dishes = await Dish.find({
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

export const getPublicTables = asyncHandler(async (req, res) => {
    const tables = await Table.find({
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
