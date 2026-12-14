
import asyncHandler from "express-async-handler";
import mongoose from "mongoose";
import crypto from "crypto";

import Order from "../models/Order.js";
import Payment from "../models/Payment.js";
import Dish from "../models/Dish.js";
import Table from "../models/Table.js";
import WaitingList from "../models/WaitingList.js";

import { notifyManagers } from "../services/notificationService.js";

const generateOrderId = () =>
    `ORD-${Date.now()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

const getPopulatedOrder = async (id) =>
    Order.findById(id)
        .populate("employee", "name email")
        .populate("table")
        .populate("items.dish");

const checkOrderAccess = (order, user) => {
    const employeeId = order.employee?._id || order.employee;

    if (
        user.role === "Employee" &&
        String(employeeId) !== String(user._id)
    ) {
        const error = new Error("You are not allowed to access this order.");
        error.statusCode = 403;
        throw error;
    }
};

const checkOrderEditable = async (order, mongoSession) => {
    if (["Completed", "Cancelled"].includes(order.status)) {
        const error = new Error("This order can no longer be modified.");
        error.statusCode = 400;
        throw error;
    }

    const paymentExists = await Payment.exists({
        order: order._id,
        status: "Success"
    }).session(mongoSession);

    if (
        order.paymentStatus !== "Unpaid" ||
        Number(order.amountPaid || 0) > 0 ||
        paymentExists
    ) {
        const error = new Error("Paid orders cannot be modified.");
        error.statusCode = 400;
        throw error;
    }
};

const calculateOrderItems = async (items, mongoSession) => {
    if (!Array.isArray(items) || items.length === 0) {
        const error = new Error("At least one dish is required.");
        error.statusCode = 400;
        throw error;
    }

    const normalizedItems = items.map((item) => ({
        dish: item.dish || item.dishId,
        quantity: Number(item.quantity)
    }));

    const dishIds = normalizedItems.map((item) => item.dish);

    if (
        dishIds.some((id) => !mongoose.Types.ObjectId.isValid(id)) ||
        new Set(dishIds.map(String)).size !== dishIds.length
    ) {
        const error = new Error("Invalid or duplicate dish selected.");
        error.statusCode = 400;
        throw error;
    }

    const dishes = await Dish.find({
        _id: { $in: dishIds },
        isAvailable: true
    }).session(mongoSession);

    if (dishes.length !== dishIds.length) {
        const error = new Error("One or more selected dishes are unavailable.");
        error.statusCode = 400;
        throw error;
    }

    let subtotal = 0;
    let gstAmount = 0;

    const calculatedItems = normalizedItems.map((item) => {
        const dish = dishes.find(
            (entry) => String(entry._id) === String(item.dish)
        );

        const quantity = item.quantity;

        if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100) {
            const error = new Error("Dish quantity must be between 1 and 100.");
            error.statusCode = 400;
            throw error;
        }

        const price = Number(dish.price);
        const gstRate = Number(dish.gstRate || 0);
        const costPrice = Number(dish.costPrice || 0);

        const itemSubtotal = price * quantity;
        const itemGst = itemSubtotal * gstRate / 100;

        subtotal += itemSubtotal;
        gstAmount += itemGst;

        return {
            dish: dish._id,
            name: dish.name,
            quantity,
            price,
            gstRate,
            costPrice,
            subtotal: itemSubtotal,
            gstAmount: itemGst
        };
    });

    return {
        items: calculatedItems,
        subtotal,
        gstAmount,
        totalAmount: Number((subtotal + gstAmount).toFixed(2))
    };
};

const notifyOrder = async (title, message, relatedId) => {
    try {
        await notifyManagers({
            title,
            message,
            type: "New Order",
            relatedId
        });
    } catch (error) {
        console.error("Order notification error:", error.message);
    }
};

const releaseTableIfNoActiveOrders = async (tableId, mongoSession) => {
    const activeOrder = await Order.exists({
        table: tableId,
        status: { $ne: "Cancelled" },
        $or: [
            { status: { $ne: "Completed" } },
            { paymentStatus: { $ne: "Paid" } }
        ]
    }).session(mongoSession);

    if (activeOrder) return;

    const table = await Table.findOne({
        _id: tableId,
        isActive: true,
        status: { $in: ["Occupied", "Reserved"] }
    }).session(mongoSession);

    if (!table) return;

    const nextCustomer = await WaitingList.findOne({
        status: "Waiting",
        customerCount: { $lte: table.capacity }
    })
        .sort({ queuePosition: 1, createdAt: 1 })
        .session(mongoSession);

    if (nextCustomer) {
        table.status = "Reserved";
        nextCustomer.status = "Called";
        nextCustomer.table = table._id;

        await nextCustomer.save({ session: mongoSession });
    } else {
        table.status = "Available";
    }

    await table.save({ session: mongoSession });
};

// Create new order
export const createOrder = asyncHandler(async (req, res) => {
    const {
        tableId,
        items,
        customerName,
        customerPhone,
        customerCount
    } = req.body;

    if (!tableId || !mongoose.Types.ObjectId.isValid(tableId)) {
        res.status(400);
        throw new Error("Valid table ID is required.");
    }

    const mongoSession = await mongoose.startSession();
    let createdOrder;

    try {
        await mongoSession.withTransaction(async () => {
            const table = await Table.findOne({
                _id: tableId,
                isActive: true
            }).session(mongoSession);

            if (!table) {
                const error = new Error("Selected table is not available.");
                error.statusCode = 400;
                throw error;
            }

            if (table.status === "Occupied") {
                const error = new Error(
                    "This table is already occupied. Add dishes to its existing order instead."
                );
                error.statusCode = 409;
                throw error;
            }

            if (!["Available", "Reserved"].includes(table.status)) {
                const error = new Error("Selected table is not available.");
                error.statusCode = 400;
                throw error;
            }

            const existingActiveOrder = await Order.exists({
                table: table._id,
                status: { $nin: ["Completed", "Cancelled"] }
            }).session(mongoSession);

            const completedUnpaidOrder = await Order.exists({
                table: table._id,
                status: "Completed",
                paymentStatus: "Unpaid"
            }).session(mongoSession);

            if (existingActiveOrder || completedUnpaidOrder) {
                const error = new Error(
                    "This table already has an active or unpaid order."
                );
                error.statusCode = 409;
                throw error;
            }

            const count = customerCount === undefined
                ? 1
                : Number(customerCount);

            if (
                !Number.isInteger(count) ||
                count < 1 ||
                count > table.capacity
            ) {
                const error = new Error(
                    "Customer count exceeds table capacity or is invalid."
                );
                error.statusCode = 400;
                throw error;
            }

            if (table.status === "Reserved") {
                const waitingEntry = await WaitingList.findOne({
                    table: table._id,
                    status: "Called"
                }).session(mongoSession);

                if (!waitingEntry) {
                    const error = new Error(
                        "This table is reserved for a waiting-list customer."
                    );
                    error.statusCode = 400;
                    throw error;
                }

                if (count > waitingEntry.customerCount) {
                    const error = new Error(
                        "Customer count exceeds the reserved customer's party size."
                    );
                    error.statusCode = 400;
                    throw error;
                }

                waitingEntry.status = "Seated";
                waitingEntry.seatedAt = new Date();

                await waitingEntry.save({ session: mongoSession });
            }

            const calculated = await calculateOrderItems(items, mongoSession);

            const [order] = await Order.create(
                [{
                    orderId: generateOrderId(),
                    employee: req.user._id,
                    table: table._id,
                    customerName: customerName?.trim() || "",
                    customerPhone: customerPhone?.trim() || "",
                    customerCount: count,
                    ...calculated,
                    amountPaid: 0,
                    paymentStatus: "Unpaid",
                    status: "Pending"
                }],
                { session: mongoSession }
            );

            table.status = "Occupied";
            await table.save({ session: mongoSession });

            createdOrder = order;
        });

        await notifyOrder(
            "New Order",
            `New order ${createdOrder.orderId} has been placed.`,
            createdOrder._id
        );

        const populatedOrder = await getPopulatedOrder(createdOrder._id);

        res.status(201).json({
            success: true,
            message: "Order created successfully.",
            order: populatedOrder
        });
    } finally {
        await mongoSession.endSession();
    }
});

// Get orders
export const getOrders = asyncHandler(async (req, res) => {
    const { status, paymentStatus, tableId, activeOnly } = req.query;

    const filter = {};

    if (req.user.role === "Employee") {
        filter.employee = req.user._id;
    }

    // Kitchen can only see Pending and Preparing orders.
    if (req.user.role === "Kitchen") {
        filter.status = { $in: ["Pending", "Preparing"] };

        // Apply a requested status only when it belongs to the kitchen queue.
        if (status) {
            if (!["Pending", "Preparing"].includes(status)) {
                filter.status = { $in: [] };
            } else {
                filter.status = status;
            }
        }
    } else if (status) {
        filter.status = status;
    }

    if (paymentStatus) {
        filter.paymentStatus = paymentStatus;
    }

    if (tableId) {
        if (!mongoose.Types.ObjectId.isValid(tableId)) {
            res.status(400);
            throw new Error("Invalid table ID.");
        }

        filter.table = tableId;
    }

    // Do not override Kitchen's restricted queue filter.
    if (activeOnly === "true" && req.user.role !== "Kitchen") {
        filter.status = { $ne: "Cancelled" };
        filter.paymentStatus = "Unpaid";
    }

    const orders = await Order.find(filter)
        .populate("employee", "name email")
        .populate("table")
        .populate("items.dish")
        .sort({ createdAt: -1 });

    res.status(200).json({
        success: true,
        count: orders.length,
        orders
    });
});

// Get single order
export const getOrderById = asyncHandler(async (req, res) => {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        res.status(400);
        throw new Error("Invalid order ID.");
    }

    const order = await getPopulatedOrder(req.params.id);

    if (!order) {
        res.status(404);
        throw new Error("Order not found.");
    }

    checkOrderAccess(order, req.user);

    res.status(200).json({
        success: true,
        order
    });
});

// Update order items
export const updateOrder = asyncHandler(async (req, res) => {
    const { items } = req.body;

    const mongoSession = await mongoose.startSession();
    let updatedOrder;

    try {
        await mongoSession.withTransaction(async () => {
            const order = await Order.findById(req.params.id)
                .session(mongoSession);

            if (!order) {
                const error = new Error("Order not found.");
                error.statusCode = 404;
                throw error;
            }

            checkOrderAccess(order, req.user);
            await checkOrderEditable(order, mongoSession);

            const calculated = await calculateOrderItems(items, mongoSession);

            order.items = calculated.items;
            order.subtotal = calculated.subtotal;
            order.gstAmount = calculated.gstAmount;
            order.totalAmount = calculated.totalAmount;

            await order.save({ session: mongoSession });

            updatedOrder = order;
        });

        const populatedOrder = await getPopulatedOrder(updatedOrder._id);

        res.status(200).json({
            success: true,
            message: "Order updated successfully.",
            order: populatedOrder
        });
    } finally {
        await mongoSession.endSession();
    }
});

// Cancel order
export const cancelOrder = asyncHandler(async (req, res) => {
    const mongoSession = await mongoose.startSession();
    let cancelledOrder;

    try {
        await mongoSession.withTransaction(async () => {
            const order = await Order.findById(req.params.id)
                .session(mongoSession);

            if (!order) {
                const error = new Error("Order not found.");
                error.statusCode = 404;
                throw error;
            }

            checkOrderAccess(order, req.user);
            await checkOrderEditable(order, mongoSession);

            order.status = "Cancelled";
            await order.save({ session: mongoSession });

            await releaseTableIfNoActiveOrders(order.table, mongoSession);

            cancelledOrder = order;
        });

        await notifyOrder(
            "Order Cancelled",
            `Order ${cancelledOrder.orderId} has been cancelled.`,
            cancelledOrder._id
        );

        const populatedOrder = await getPopulatedOrder(cancelledOrder._id);

        res.status(200).json({
            success: true,
            message: "Order cancelled successfully.",
            order: populatedOrder
        });
    } finally {
        await mongoSession.endSession();
    }
});

// Update order status
export const updateOrderStatus = asyncHandler(async (req, res) => {
    const { status } = req.body;

    const isKitchen = req.user.role === "Kitchen";

    // Kitchen cannot mark orders Completed.
    const allowedStatuses = isKitchen
        ? ["Preparing", "Ready"]
        : ["Preparing", "Ready", "Completed"];

    if (!allowedStatuses.includes(status)) {
        res.status(403);
        throw new Error(
            isKitchen
                ? "Kitchen can only update orders to Preparing or Ready."
                : "Invalid order status."
        );
    }

    const allowedTransitions = {
        Pending: ["Preparing"],
        Preparing: ["Ready"],
        Ready: ["Completed"]
    };

    const mongoSession = await mongoose.startSession();
    let updatedOrder;

    try {
        await mongoSession.withTransaction(async () => {
            const order = await Order.findById(req.params.id)
                .session(mongoSession);

            if (!order) {
                const error = new Error("Order not found.");
                error.statusCode = 404;
                throw error;
            }

            checkOrderAccess(order, req.user);

            if (!allowedTransitions[order.status]?.includes(status)) {
                const error = new Error(
                    `Cannot change order status from ${order.status} to ${status}.`
                );
                error.statusCode = 400;
                throw error;
            }

            order.status = status;

            await order.save({ session: mongoSession });

            updatedOrder = order;
        });

        await notifyOrder(
            "Order Status Updated",
            `Order ${updatedOrder.orderId} is now ${updatedOrder.status}.`,
            updatedOrder._id
        );

        const populatedOrder = await getPopulatedOrder(updatedOrder._id);

        res.status(200).json({
            success: true,
            message: "Order status updated successfully.",
            order: populatedOrder
        });
    } finally {
        await mongoSession.endSession();
    }
});
