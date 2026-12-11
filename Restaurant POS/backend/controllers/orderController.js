
import asyncHandler from "express-async-handler";
import mongoose from "mongoose";

import Order from "../models/Order.js";
import Payment from "../models/Payment.js";
import DiningSession from "../models/DiningSession.js";
import Dish from "../models/Dish.js";
import Table from "../models/Table.js";

import {
    notifyManagers,
    createNotification
} from "../services/notificationService.js";

const generateOrderId = () => {
    return `ORD-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;
};

const getPopulatedOrder = async (id) => {
    return Order.findById(id)
        .populate("employee", "name email")
        .populate("table", "tableNumber name")
        .populate("diningSession");
};

const checkOrderAccess = (order, user) => {
    if (
        user.role === "Employee" &&
        order.employee.toString() !== user._id.toString()
    ) {
        const error = new Error(
            "You cannot access another employee's order."
        );
        error.statusCode = 403;
        throw error;
    }
};

const checkOrderEditable = async (order, session) => {
    if (
        order.status === "Completed" ||
        order.status === "Cancelled"
    ) {
        throw new Error("This order can no longer be edited.");
    }

    if (
        order.paymentStatus !== "Unpaid" ||
        order.amountPaid > 0
    ) {
        throw new Error(
            "Orders cannot be edited or cancelled after payment has started."
        );
    }

    const payment = await Payment.findOne({
        order: order._id,
        status: "Success"
    }).session(session);

    if (payment) {
        throw new Error(
            "Orders cannot be edited or cancelled after payment has started."
        );
    }
};

const calculateOrderItems = async (items, session = null) => {
    if (!Array.isArray(items) || items.length === 0) {
        throw new Error("Please add at least one dish to the order.");
    }

    const dishIds = items.map(item => item.dishId);

    if (
        dishIds.some(id => !mongoose.Types.ObjectId.isValid(id)) ||
        new Set(dishIds.map(String)).size !== dishIds.length
    ) {
        throw new Error("Invalid or duplicate dish selection.");
    }

    let dishesQuery = Dish.find({
        _id: { $in: dishIds },
        isAvailable: true
    });

    if (session) {
        dishesQuery = dishesQuery.session(session);
    }

    const dishes = await dishesQuery;

    if (dishes.length !== dishIds.length) {
        throw new Error("One or more selected dishes are unavailable.");
    }

    const orderItems = [];
    let subtotal = 0;
    let gstAmount = 0;

    for (const item of items) {
        const quantity = Number(item.quantity);

        if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100) {
            throw new Error(
                "Each dish quantity must be between 1 and 100."
            );
        }

        const dish = dishes.find(
            currentDish =>
                currentDish._id.toString() === String(item.dishId)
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

    return {
        items: orderItems,
        subtotal,
        gstAmount,
        totalAmount: Number((subtotal + gstAmount).toFixed(2))
    };
};

// CREATE ORDER
const createOrder = asyncHandler(async (req, res) => {
    const { sessionId, items } = req.body;

    if (!mongoose.Types.ObjectId.isValid(sessionId)) {
        res.status(400);
        throw new Error("Invalid dining session ID.");
    }

    const diningSession = await DiningSession.findOne({
        _id: sessionId,
        status: "Active"
    });

    if (!diningSession) {
        res.status(404);
        throw new Error("Active dining session not found.");
    }

    if (
        req.user.role === "Employee" &&
        diningSession.openedBy.toString() !== req.user._id.toString()
    ) {
        res.status(403);
        throw new Error(
            "You can only create orders for your own dining sessions."
        );
    }

    const table = await Table.findOne({
        _id: diningSession.table,
        currentSession: diningSession._id,
        status: "Occupied",
        isActive: true
    });

    if (!table) {
        res.status(400);
        throw new Error(
            "The table is not occupied by this dining session."
        );
    }

    const calculated = await calculateOrderItems(items);

    const order = await Order.create({
        orderId: generateOrderId(),
        diningSession: diningSession._id,
        employee: req.user._id,
        table: diningSession.table,
        ...calculated
    });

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

    const populatedOrder = await getPopulatedOrder(order._id);

    res.status(201).json({
        success: true,
        message: "Order placed successfully.",
        order: populatedOrder
    });
});

// GET ALL ORDERS
const getOrders = asyncHandler(async (req, res) => {
    const filter = {};

    if (req.user.role === "Employee") {
        filter.employee = req.user._id;
    }

    if (req.query.status) {
        filter.status = req.query.status;
    }

    if (req.query.paymentStatus) {
        filter.paymentStatus = req.query.paymentStatus;
    }

    if (req.query.sessionId) {
        if (!mongoose.Types.ObjectId.isValid(req.query.sessionId)) {
            res.status(400);
            throw new Error("Invalid dining session ID.");
        }

        filter.diningSession = req.query.sessionId;
    }

    const orders = await Order.find(filter)
        .populate("employee", "name email")
        .populate("table", "tableNumber name")
        .populate("diningSession")
        .sort({ createdAt: -1 });

    res.status(200).json({
        success: true,
        count: orders.length,
        orders
    });
});

// GET SINGLE ORDER
const getOrderById = asyncHandler(async (req, res) => {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        res.status(400);
        throw new Error("Invalid order ID.");
    }

    const order = await Order.findById(req.params.id);

    if (!order) {
        res.status(404);
        throw new Error("Order not found.");
    }

    checkOrderAccess(order, req.user);

    const populatedOrder = await getPopulatedOrder(order._id);

    res.status(200).json({
        success: true,
        order: populatedOrder
    });
});

// EDIT ORDER
const updateOrder = asyncHandler(async (req, res) => {
    const { items } = req.body;
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400);
        throw new Error("Invalid order ID.");
    }

    const mongoSession = await mongoose.startSession();

    try {
        await mongoSession.withTransaction(async () => {
            const order = await Order.findById(id).session(mongoSession);

            if (!order) {
                res.status(404);
                throw new Error("Order not found.");
            }

            checkOrderAccess(order, req.user);
            await checkOrderEditable(order, mongoSession);

            const diningSession = await DiningSession.findOne({
                _id: order.diningSession,
                status: "Active"
            }).session(mongoSession);

            if (!diningSession) {
                res.status(400);
                throw new Error("The dining session is no longer active.");
            }

            const calculated = await calculateOrderItems(
                items,
                mongoSession
            );

            order.items = calculated.items;
            order.subtotal = calculated.subtotal;
            order.gstAmount = calculated.gstAmount;
            order.totalAmount = calculated.totalAmount;

            await order.save({ session: mongoSession });
        });
    } finally {
        await mongoSession.endSession();
    }

    const updatedOrder = await getPopulatedOrder(id);

    res.status(200).json({
        success: true,
        message: "Order updated successfully.",
        order: updatedOrder
    });
});

// CANCEL ORDER
const cancelOrder = asyncHandler(async (req, res) => {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400);
        throw new Error("Invalid order ID.");
    }

    const mongoSession = await mongoose.startSession();

    try {
        await mongoSession.withTransaction(async () => {
            const order = await Order.findById(id).session(mongoSession);

            if (!order) {
                res.status(404);
                throw new Error("Order not found.");
            }

            checkOrderAccess(order, req.user);
            await checkOrderEditable(order, mongoSession);

            order.status = "Cancelled";

            await order.save({ session: mongoSession });
        });
    } finally {
        await mongoSession.endSession();
    }

    const cancelledOrder = await getPopulatedOrder(id);

    try {
        await createNotification({
            recipient: cancelledOrder.employee._id,
            title: "Order Cancelled",
            message: `Your order ${cancelledOrder.orderId} has been cancelled.`,
            type: "Order Status",
            relatedId: cancelledOrder._id
        });
    } catch (error) {
        console.error("Order cancellation notification failed:", error.message);
    }

    res.status(200).json({
        success: true,
        message: "Order cancelled successfully.",
        order: cancelledOrder
    });
});

// UPDATE ORDER STATUS
const updateOrderStatus = asyncHandler(async (req, res) => {
    const { status } = req.body;
    const { id } = req.params;

    const allowedStatuses = [
        "Preparing",
        "Ready",
        "Completed"
    ];

    if (!allowedStatuses.includes(status)) {
        res.status(400);
        throw new Error("Invalid order status.");
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400);
        throw new Error("Invalid order ID.");
    }

    const order = await Order.findById(id);

    if (!order) {
        res.status(404);
        throw new Error("Order not found.");
    }

    checkOrderAccess(order, req.user);

    if (
        order.status === "Completed" ||
        order.status === "Cancelled"
    ) {
        res.status(400);
        throw new Error("This order can no longer be updated.");
    }

    const transitions = {
        Pending: ["Preparing"],
        Preparing: ["Ready"],
        Ready: ["Completed"]
    };

    if (!transitions[order.status]?.includes(status)) {
        res.status(400);
        throw new Error(
            `Cannot change order from ${order.status} to ${status}.`
        );
    }

    order.status = status;
    await order.save();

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

    const updatedOrder = await getPopulatedOrder(order._id);

    res.status(200).json({
        success: true,
        message: `Order status updated to ${status}.`,
        order: updatedOrder
    });
});

export {
    createOrder,
    getOrders,
    getOrderById,
    updateOrder,
    cancelOrder,
    updateOrderStatus
};
