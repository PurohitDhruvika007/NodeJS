
import asyncHandler from "express-async-handler";
import mongoose from "mongoose";
import crypto from "crypto";

import Payment from "../models/Payment.js";
import Order from "../models/Order.js";
import Table from "../models/Table.js";
import WaitingList from "../models/WaitingList.js";
import User from "../models/User.js";
import Notification from "../models/Notification.js";

import { createInvoiceForOrder } from "./invoiceController.js";

const getRestaurantId = (req) => {
    const id = req.user?.restaurant?._id || req.user?.restaurant;

    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
        const error = new Error(
            "Your account is not linked to a valid restaurant."
        );
        error.statusCode = 403;
        throw error;
    }

    return id;
};

const generatePaymentId = () =>
    `PAY-${Date.now()}-${crypto.randomBytes(4).toString("hex")}`;

const checkEmployeeOrderAccess = (order, user, restaurantId) => {
    if (String(order.restaurant) !== String(restaurantId)) {
        const error = new Error("You are not allowed to access this order.");
        error.statusCode = 403;
        throw error;
    }

    // Online order payment is handled by Manager only.
    if (
        order.orderType === "Online" &&
        user?.role !== "Manager"
    ) {
        const error = new Error(
            "Only a Manager can collect payment for online orders."
        );
        error.statusCode = 403;
        throw error;
    }

    if (
        user?.role === "Employee" &&
        String(order.employee) !== String(user._id)
    ) {
        const error = new Error(
            "You are not allowed to access this order."
        );
        error.statusCode = 403;
        throw error;
    }

    if (
        user?.role === "Employee" &&
        order.orderType === "Takeaway"
    ) {
        const error = new Error(
            "Only a Manager can collect payment for takeaway orders."
        );
        error.statusCode = 403;
        throw error;
    }
};

const notifyPayment = async (
    restaurantId,
    title,
    message,
    relatedId
) => {
    try {
        const managers = await User.find({
            restaurant: restaurantId,
            role: "Manager",
            isActive: true
        }).select("_id");

        if (!managers.length) return;

        await Notification.insertMany(
            managers.map((manager) => ({
                restaurant: restaurantId,
                recipient: manager._id,
                title,
                message,
                type: "Payment",
                relatedId
            }))
        );
    } catch (error) {
        console.error("Payment notification error:", error.message);
    }
};

const releaseTableAfterPayment = async (
    tableId,
    session,
    restaurantId
) => {
    if (!tableId) {
        return {
            released: false,
            assignedWaitingCustomer: null
        };
    }

    const activeOrders = await Order.find({
        restaurant: restaurantId,
        table: tableId,
        status: { $ne: "Cancelled" },
        $or: [
            { status: { $ne: "Completed" } },
            { paymentStatus: { $ne: "Paid" } }
        ]
    }).session(session);

    if (activeOrders.length > 0) {
        return {
            released: false,
            assignedWaitingCustomer: null
        };
    }

    const table = await Table.findOne({
        _id: tableId,
        restaurant: restaurantId
    }).session(session);

    if (!table || !table.isActive || table.status === "Cleaning") {
        return {
            released: false,
            assignedWaitingCustomer: null
        };
    }

    const waitingCustomers = await WaitingList.find({
        restaurant: restaurantId,
        status: "Waiting",
        customerCount: { $lte: table.capacity }
    })
        .sort({ queuePosition: 1, createdAt: 1 })
        .session(session);

    const nextCustomer = waitingCustomers[0];

    if (nextCustomer) {
        nextCustomer.status = "Called";
        nextCustomer.table = table._id;

        await nextCustomer.save({ session });

        table.status = "Reserved";
        await table.save({ session });

        return {
            released: true,
            assignedWaitingCustomer: nextCustomer
        };
    }

    table.status = "Available";
    await table.save({ session });

    return {
        released: true,
        assignedWaitingCustomer: null
    };
};

const getExistingPaymentResponse = async (
    payment,
    requestedOrderId,
    user,
    restaurantId
) => {
    if (String(payment.order) !== String(requestedOrderId)) {
        const error = new Error(
            "This idempotency key has already been used for another order."
        );
        error.statusCode = 409;
        throw error;
    }

    const order = await Order.findOne({
        _id: payment.order,
        restaurant: restaurantId
    });

    if (!order) {
        const error = new Error("Payment order not found.");
        error.statusCode = 404;
        throw error;
    }

    checkEmployeeOrderAccess(order, user, restaurantId);

    const invoice = await createInvoiceForOrder({
        orderId: order._id,
        paymentId: payment._id,
        generatedBy: payment.receivedBy
    });

    const populatedPayment = await Payment.findOne({
        _id: payment._id,
        restaurant: restaurantId
    })
        .populate("order")
        .populate("receivedBy", "name email");

    const freshOrder = await Order.findOne({
        _id: order._id,
        restaurant: restaurantId
    })
        .populate("employee", "name email")
        .populate("table");

    return {
        payment: populatedPayment,
        order: freshOrder,
        invoice
    };
};

export const createPayment = asyncHandler(async (req, res) => {
    const restaurantId = getRestaurantId(req);

    const {
        orderId,
        amount,
        method,
        idempotencyKey,
        transactionReference = ""
    } = req.body;

    if (!orderId || !mongoose.Types.ObjectId.isValid(orderId)) {
        res.status(400);
        throw new Error("Valid order ID is required.");
    }

    if (
        typeof idempotencyKey !== "string" ||
        !idempotencyKey.trim()
    ) {
        res.status(400);
        throw new Error("Idempotency key is required.");
    }

    const normalizedKey = idempotencyKey.trim();

    if (!["Cash", "UPI", "Card"].includes(method)) {
        res.status(400);
        throw new Error("Invalid payment method.");
    }

    if (typeof transactionReference !== "string") {
        res.status(400);
        throw new Error("Invalid transaction reference.");
    }

    const paymentAmount = Number(amount);

    if (!Number.isFinite(paymentAmount) || paymentAmount <= 0) {
        res.status(400);
        throw new Error("Valid payment amount is required.");
    }

    const existingPayment = await Payment.findOne({
        restaurant: restaurantId,
        idempotencyKey: normalizedKey
    });

    if (existingPayment) {
        const result = await getExistingPaymentResponse(
            existingPayment,
            orderId,
            req.user,
            restaurantId
        );

        return res.status(200).json({
            success: true,
            message: "Payment already processed.",
            ...result
        });
    }

    const mongoSession = await mongoose.startSession();

    let createdPayment = null;
    let updatedOrder = null;

    let tableResult = {
        released: false,
        assignedWaitingCustomer: null
    };

    let paymentCreatedNow = false;

    try {
        await mongoSession.withTransaction(async () => {
            const duplicate = await Payment.findOne({
                restaurant: restaurantId,
                idempotencyKey: normalizedKey
            }).session(mongoSession);

            if (duplicate) {
                if (String(duplicate.order) !== String(orderId)) {
                    const error = new Error(
                        "This idempotency key has already been used for another order."
                    );
                    error.statusCode = 409;
                    throw error;
                }

                createdPayment = duplicate;

                updatedOrder = await Order.findOne({
                    _id: duplicate.order,
                    restaurant: restaurantId
                }).session(mongoSession);

                return;
            }

            const order = await Order.findOne({
                _id: orderId,
                restaurant: restaurantId
            }).session(mongoSession);

            if (!order) {
                const error = new Error("Order not found.");
                error.statusCode = 404;
                throw error;
            }

            checkEmployeeOrderAccess(order, req.user, restaurantId);

            if (order.status === "Cancelled") {
                const error = new Error(
                    "Cancelled orders cannot be paid."
                );
                error.statusCode = 400;
                throw error;
            }

            if (order.status !== "Completed") {
                const error = new Error(
                    "Order must be Completed before payment."
                );
                error.statusCode = 400;
                throw error;
            }

            const existingOrderPayment = await Payment.findOne({
                restaurant: restaurantId,
                order: order._id
            }).session(mongoSession);

            if (existingOrderPayment) {
                const error = new Error(
                    "This order has already been paid."
                );
                error.statusCode = 409;
                throw error;
            }

            if (order.paymentStatus !== "Unpaid") {
                const error = new Error(
                    "This order is not available for payment."
                );
                error.statusCode = 400;
                throw error;
            }

            const totalAmount = Number(
                Number(order.totalAmount).toFixed(2)
            );

            const receivedAmount = Number(
                paymentAmount.toFixed(2)
            );

            if (receivedAmount !== totalAmount) {
                const error = new Error(
                    `Full payment required. Exact amount: ${totalAmount.toFixed(2)}.`
                );
                error.statusCode = 400;
                throw error;
            }

            const payment = new Payment({
                restaurant: restaurantId,
                paymentId: generatePaymentId(),
                idempotencyKey: normalizedKey,
                order: order._id,
                receivedBy: req.user._id,
                amount: totalAmount,
                method,
                status: "Success",
                transactionReference: transactionReference.trim()
            });

            await payment.save({ session: mongoSession });

            order.amountPaid = totalAmount;
            order.paymentStatus = "Paid";

            await order.save({ session: mongoSession });

            // Only Dine-in orders release tables.
            if (order.orderType === "Dine-in" && order.table) {
                tableResult = await releaseTableAfterPayment(
                    order.table,
                    mongoSession,
                    restaurantId
                );
            }

            createdPayment = payment;
            updatedOrder = order;
            paymentCreatedNow = true;
        });

        if (!createdPayment || !updatedOrder) {
            throw new Error("Payment could not be processed.");
        }

        const invoice = await createInvoiceForOrder({
            orderId: updatedOrder._id,
            paymentId: createdPayment._id,
            generatedBy: createdPayment.receivedBy
        });

        if (paymentCreatedNow) {
            await notifyPayment(
                restaurantId,
                "Payment Received",
                `Full payment of Rs. ${Number(createdPayment.amount).toFixed(2)} received for order ${updatedOrder.orderId}.`,
                updatedOrder._id
            );
        }

        const populatedPayment = await Payment.findOne({
            _id: createdPayment._id,
            restaurant: restaurantId
        })
            .populate("order")
            .populate("receivedBy", "name email");

        const freshOrder = await Order.findOne({
            _id: updatedOrder._id,
            restaurant: restaurantId
        })
            .populate("employee", "name email")
            .populate("table");

        return res.status(paymentCreatedNow ? 201 : 200).json({
            success: true,
            message: paymentCreatedNow
                ? "Full payment received and invoice generated successfully."
                : "Payment already processed.",
            payment: populatedPayment,
            order: freshOrder,
            invoice,
            tableReleased: paymentCreatedNow
                ? tableResult.released
                : false,
            assignedWaitingCustomer: paymentCreatedNow
                ? tableResult.assignedWaitingCustomer
                : null
        });
    } catch (error) {
        if (error.code === 11000) {
            const duplicateByKey = await Payment.findOne({
                restaurant: restaurantId,
                idempotencyKey: normalizedKey
            });

            if (duplicateByKey) {
                const result = await getExistingPaymentResponse(
                    duplicateByKey,
                    orderId,
                    req.user,
                    restaurantId
                );

                return res.status(200).json({
                    success: true,
                    message: "Payment already processed.",
                    ...result
                });
            }

            const duplicateByOrder = await Payment.findOne({
                restaurant: restaurantId,
                order: orderId
            });

            if (duplicateByOrder) {
                res.status(409);
                throw new Error("This order has already been paid.");
            }
        }

        throw error;
    } finally {
        await mongoSession.endSession();
    }
});
