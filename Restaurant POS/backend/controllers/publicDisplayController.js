
import asyncHandler from "express-async-handler";
import Order from "../models/Order.js";

export const getPublicDisplayOrders = asyncHandler(async (req, res) => {
    const orders = await Order.find({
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
