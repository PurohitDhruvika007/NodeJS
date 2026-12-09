import { notifyManagers } from "../services/notificationService.js";
import asyncHandler from "express-async-handler";
import mongoose from "mongoose";
import Order from "../models/Order.js";
import DiningSession from "../models/DiningSession.js";
import Dish from "../models/Dish.js";
import { createNotification } from "../services/notificationService.js";

const generateOrderId = () => {
    return `ORD-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;
};

const createOrder = asyncHandler(async (req, res) => {
    const { sessionId, items } = req.body;

    if (!mongoose.Types.ObjectId.isValid(sessionId)) {
        res.status(400);
        throw new Error("Invalid dining session ID.");
    }

    if (!Array.isArray(items) || items.length === 0) {
        res.status(400);
        throw new Error("Please add at least one dish to the order.");
    }

    const session = await DiningSession.findOne({
        _id: sessionId,
        status: "Active"
    });

    if (!session) {
        res.status(404);
        throw new Error("Active dining session not found.");
    }

    const table = await mongoose.model("Table").findOne({
        _id: session.table,
        currentSession: session._id,
        status: "Occupied",
        isActive: true
    });

    if (!table) {
        res.status(400);
        throw new Error("The table is not occupied by this dining session.");
    }

    const dishIds = items.map(item => item.dishId);

    if (
        dishIds.some(id => !mongoose.Types.ObjectId.isValid(id)) ||
        new Set(dishIds.map(String)).size !== dishIds.length
    ) {
        res.status(400);
        throw new Error("Invalid or duplicate dish selection.");
    }

    const dishes = await Dish.find({
        _id: { $in: dishIds },
        isAvailable: true
    });

    if (dishes.length !== dishIds.length) {
        res.status(400);
        throw new Error("One or more selected dishes are unavailable.");
    }

    const orderItems = [];
    let subtotal = 0;
    let gstAmount = 0;

    for (const item of items) {
        const quantity = Number(item.quantity);

        if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100) {
            res.status(400);
            throw new Error("Each dish quantity must be between 1 and 100.");
        }

        const dish = dishes.find(
            d => d._id.toString() === item.dishId
        );

        const itemSubtotal = dish.price * quantity;
        const itemGST = itemSubtotal * dish.gstRate / 100;

        orderItems.push({
            dish: dish._id,
            name: dish.name,
            quantity,
            price: dish.price,
            gstRate: dish.gstRate,
            costPrice: dish.costPrice,
            subtotal: Number(itemSubtotal.toFixed(2)),
            gstAmount: Number(itemGST.toFixed(2))
        });

        subtotal += itemSubtotal;
        gstAmount += itemGST;
    }

    subtotal = Number(subtotal.toFixed(2));
    gstAmount = Number(gstAmount.toFixed(2));
    const totalAmount = Number((subtotal + gstAmount).toFixed(2));

    const order = await Order.create({
        orderId: generateOrderId(),
        diningSession: session._id,
        employee: req.user._id,
        table: session.table,
        items: orderItems,
        subtotal,
        gstAmount,
        totalAmount
    });

    // Notify all active managers about the new order
    try {
        await notifyManagers({
            title: "New Order Received",
            message: `A new order ${order.orderId} has been placed.`,
            type: "New Order",
            relatedId: order._id
        });
    } catch (error) {
        console.error("Order notification failed:", error.message);
    }

    const populatedOrder = await Order.findById(order._id)
        .populate("employee", "name email")
        .populate("table", "tableNumber name")
        .populate("diningSession");

    res.status(201).json({
        success: true,
        message: "Order placed successfully.",
        order: populatedOrder
    });
});

const getOrders = asyncHandler(async (req, res) => {
    const filter = {};

    if (req.user.role === "Employee") {
        filter.employee = req.user._id;
    }

    if (req.query.status) {
        filter.status = req.query.status;
    }

    if (req.query.sessionId) {
        filter.diningSession = req.query.sessionId;
    }

    const orders = await Order.find(filter)
        .populate("employee", "name email")
        .populate("table", "tableNumber name")
        .sort({ createdAt: -1 });

    res.status(200).json({
        success: true,
        count: orders.length,
        orders
    });
});

const getOrderById = asyncHandler(async (req, res) => {
    const order = await Order.findById(req.params.id)
        .populate("employee", "name email")
        .populate("table", "tableNumber name")
        .populate("diningSession");

    if (!order) {
        res.status(404);
        throw new Error("Order not found.");
    }

    if (
        req.user.role === "Employee" &&
        order.employee._id.toString() !== req.user._id.toString()
    ) {
        res.status(403);
        throw new Error("You cannot access another employee's order.");
    }

    res.status(200).json({
        success: true,
        order
    });
});


const updateOrderStatus = asyncHandler(async (req, res) => {
    const { status } = req.body;

    const allowedStatuses = [
        "Preparing",
        "Ready",
        "Completed",
        "Cancelled"
    ];

    if (!allowedStatuses.includes(status)) {
        res.status(400);
        throw new Error("Invalid order status.");
    }

    const order = await Order.findById(req.params.id);

    if (!order) {
        res.status(404);
        throw new Error("Order not found.");
    }

    if (
        req.user.role === "Employee" &&
        order.employee.toString() !== req.user._id.toString()
    ) {
        res.status(403);
        throw new Error("You cannot update another employee's order.");
    }

    if (
        order.status === "Completed" ||
        order.status === "Cancelled"
    ) {
        res.status(400);
        throw new Error("This order can no longer be updated.");
    }

    const transitions = {
        Pending: ["Preparing", "Cancelled"],
        Preparing: ["Ready", "Cancelled"],
        Ready: ["Completed", "Cancelled"]
    };

    if (!transitions[order.status]?.includes(status)) {
        res.status(400);
        throw new Error(`Cannot change order from ${order.status} to ${status}.`);
    }

    order.status = status;
    await order.save();

    // Notify employee about order status update
    try {
        await createNotification({
            recipient: order.employee,
            title: "Order Status Updated",
            message: `Your order ${order.orderId} is now ${order.status}.`,
            type: "Order Status",
            relatedId: order._id
        });
    } catch (error) {
        console.error("Order status notification failed:", error.message);
    }

    res.status(200).json({
        success: true,
        message: `Order status updated to ${status}.`,
        order
    });
});


export {
    createOrder,
    getOrders,
    getOrderById,
    updateOrderStatus
};