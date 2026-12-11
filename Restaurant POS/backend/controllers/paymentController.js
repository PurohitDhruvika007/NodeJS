
import asyncHandler from "express-async-handler";
import mongoose from "mongoose";
import crypto from "crypto";

import Payment from "../models/Payment.js";
import Order from "../models/Order.js";
import { notifyManagers } from "../services/notificationService.js";

const generatePaymentId = () => {
    return `PAY-${Date.now()}-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
};

const checkEmployeeOrderAccess = (order, user) => {
    if (
        user.role === "Employee" &&
        order.employee.toString() !== user._id.toString()
    ) {
        const error = new Error("You are not allowed to access this order.");
        error.statusCode = 403;
        throw error;
    }
};

const returnExistingPayment = async (idempotencyKey, orderId, res) => {
    const existingPayment = await Payment.findOne({ idempotencyKey });

    if (!existingPayment) {
        return false;
    }

    if (existingPayment.order.toString() !== orderId.toString()) {
        res.status(409);
        throw new Error("This idempotency key has already been used.");
    }

    const populatedPayment = await Payment.findById(existingPayment._id)
        .populate("order", "orderId totalAmount amountPaid paymentStatus")
        .populate("receivedBy", "name email");

    res.status(200).json({
        success: true,
        message: "Payment already processed.",
        payment: populatedPayment
    });

    return true;
};

const sendPaymentNotification = async ({
    title,
    message,
    relatedId
}) => {
    try {
        await notifyManagers({
            title,
            message,
            type: "Payment",
            relatedId
        });
    } catch (notificationError) {
        console.error(
            "Payment notification failed:",
            notificationError
        );
    }
};

// @desc    Create payment for an order
// @route   POST /api/payments
// @access  Employee
const createPayment = asyncHandler(async (req, res) => {
    const {
        orderId,
        amount,
        method,
        idempotencyKey,
        transactionReference = ""
    } = req.body;

    if (!orderId || !mongoose.Types.ObjectId.isValid(orderId)) {
        res.status(400);
        throw new Error("Please provide a valid order ID.");
    }

    if (!idempotencyKey || typeof idempotencyKey !== "string") {
        res.status(400);
        throw new Error("Idempotency key is required.");
    }

    if (!["Cash", "UPI", "Card"].includes(method)) {
        res.status(400);
        throw new Error("Please select a valid payment method.");
    }

    const paymentAmount = Number(amount);

    if (!Number.isFinite(paymentAmount) || paymentAmount <= 0) {
        res.status(400);
        throw new Error("Payment amount must be greater than zero.");
    }

    if (await returnExistingPayment(idempotencyKey, orderId, res)) {
        return;
    }

    const session = await mongoose.startSession();

    let createdPayment = null;
    let updatedOrder = null;

    try {
        await session.withTransaction(async () => {
            const existingPayment = await Payment.findOne({
                idempotencyKey
            }).session(session);

            if (existingPayment) {
                if (existingPayment.order.toString() !== orderId.toString()) {
                    const error = new Error(
                        "This idempotency key has already been used."
                    );
                    error.statusCode = 409;
                    throw error;
                }

                createdPayment = existingPayment;
                return;
            }

            const order = await Order.findById(orderId).session(session);

            if (!order) {
                const error = new Error("Order not found.");
                error.statusCode = 404;
                throw error;
            }

            checkEmployeeOrderAccess(order, req.user);

            if (order.status === "Cancelled") {
                const error = new Error(
                    "Payment cannot be collected for a cancelled order."
                );
                error.statusCode = 400;
                throw error;
            }

            if (order.paymentStatus === "Paid") {
                const error = new Error("This order is already fully paid.");
                error.statusCode = 400;
                throw error;
            }

            const successfulPayments = await Payment.find({
                order: order._id,
                status: "Success"
            }).session(session);

            const alreadyPaid = successfulPayments.reduce(
                (total, payment) => total + payment.amount,
                0
            );

            const remainingAmount = Math.max(
                0,
                Number((order.totalAmount - alreadyPaid).toFixed(2))
            );

            if (paymentAmount > remainingAmount + 0.001) {
                const error = new Error(
                    `Payment exceeds the remaining balance of ₹${remainingAmount.toFixed(2)}.`
                );
                error.statusCode = 400;
                throw error;
            }

            const payments = await Payment.create(
                [
                    {
                        paymentId: generatePaymentId(),
                        idempotencyKey,
                        order: order._id,
                        receivedBy: req.user._id,
                        amount: Number(paymentAmount.toFixed(2)),
                        method,
                        status: "Success",
                        transactionReference
                    }
                ],
                { session }
            );

            createdPayment = payments[0];

            const newAmountPaid = Number(
                (alreadyPaid + paymentAmount).toFixed(2)
            );

            order.amountPaid = newAmountPaid;

            if (newAmountPaid >= order.totalAmount - 0.001) {
                order.paymentStatus = "Paid";
                order.amountPaid = Number(order.totalAmount.toFixed(2));
            } else if (newAmountPaid > 0) {
                order.paymentStatus = "Partially Paid";
            } else {
                order.paymentStatus = "Unpaid";
            }

            await order.save({ session });

            updatedOrder = order;
        });

        if (!createdPayment) {
            res.status(500);
            throw new Error("Payment could not be processed.");
        }

        await sendPaymentNotification({
            title: "Payment Received",
            message: `Payment of ₹${createdPayment.amount.toFixed(2)} received for order ${updatedOrder?.orderId || orderId}.`,
            relatedId: updatedOrder?._id || orderId
        });

        const populatedPayment = await Payment.findById(createdPayment._id)
            .populate("order", "orderId totalAmount amountPaid paymentStatus")
            .populate("receivedBy", "name email");

        const freshOrder = await Order.findById(orderId);

        res.status(201).json({
            success: true,
            message: "Payment collected successfully.",
            payment: populatedPayment,
            order: freshOrder
        });
    } catch (error) {
        if (error.code === 11000) {
            const existingPayment = await Payment.findOne({
                idempotencyKey
            });

            if (existingPayment) {
                if (existingPayment.order.toString() !== orderId.toString()) {
                    res.status(409);
                    throw new Error(
                        "This idempotency key has already been used."
                    );
                }

                const populatedPayment = await Payment.findById(
                    existingPayment._id
                )
                    .populate("order", "orderId totalAmount amountPaid paymentStatus")
                    .populate("receivedBy", "name email");

                res.status(200).json({
                    success: true,
                    message: "Payment already processed.",
                    payment: populatedPayment
                });

                return;
            }
        }

        if (error.statusCode) {
            res.status(error.statusCode);
        }

        throw error;
    } finally {
        await session.endSession();
    }
});

// @desc    Get payments
// @route   GET /api/payments
// @access  Manager, Employee
const getPayments = asyncHandler(async (req, res) => {
    const {
        status,
        method,
        orderId
    } = req.query;

    const filter = {};

    if (req.user.role === "Employee") {
        filter.receivedBy = req.user._id;
    }

    if (status) {
        filter.status = status;
    }

    if (method) {
        filter.method = method;
    }

    if (orderId) {
        if (!mongoose.Types.ObjectId.isValid(orderId)) {
            res.status(400);
            throw new Error("Invalid order ID.");
        }

        filter.order = orderId;
    }

    const payments = await Payment.find(filter)
        .populate(
            "order",
            "orderId totalAmount amountPaid paymentStatus status"
        )
        .populate("receivedBy", "name email")
        .sort({ createdAt: -1 });

    res.status(200).json({
        success: true,
        count: payments.length,
        payments
    });
});

// @desc    Refund a payment
// @route   PATCH /api/payments/:id/refund
// @access  Manager
const refundPayment = asyncHandler(async (req, res) => {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400);
        throw new Error("Invalid payment ID.");
    }

    const session = await mongoose.startSession();

    let refundedPayment = null;
    let updatedOrder = null;

    try {
        await session.withTransaction(async () => {
            const payment = await Payment.findById(id).session(session);

            if (!payment) {
                const error = new Error("Payment not found.");
                error.statusCode = 404;
                throw error;
            }

            if (payment.status !== "Success") {
                const error = new Error(
                    "Only successful payments can be refunded."
                );
                error.statusCode = 400;
                throw error;
            }

            const order = await Order.findById(payment.order).session(session);

            if (!order) {
                const error = new Error("Related order not found.");
                error.statusCode = 404;
                throw error;
            }

            payment.status = "Refunded";
            payment.refundAt = new Date();

            await payment.save({ session });

            const successfulPayments = await Payment.find({
                order: order._id,
                status: "Success"
            }).session(session);

            const refundedPayments = await Payment.find({
                order: order._id,
                status: "Refunded"
            }).session(session);

            const netPaid = successfulPayments.reduce(
                (total, item) => total + item.amount,
                0
            );

            order.amountPaid = Number(netPaid.toFixed(2));

            if (netPaid >= order.totalAmount - 0.001) {
                order.paymentStatus = "Paid";
            } else if (netPaid > 0) {
                order.paymentStatus = "Partially Paid";
            } else if (refundedPayments.length > 0) {
                order.paymentStatus = "Refunded";
            } else {
                order.paymentStatus = "Unpaid";
            }

            await order.save({ session });

            refundedPayment = payment;
            updatedOrder = order;
        });

        await sendPaymentNotification({
            title: "Payment Refunded",
            message: `Payment ${refundedPayment.paymentId} of ₹${refundedPayment.amount.toFixed(2)} has been refunded.`,
            relatedId: updatedOrder?._id || refundedPayment.order
        });

        const populatedPayment = await Payment.findById(refundedPayment._id)
            .populate("order", "orderId totalAmount amountPaid paymentStatus")
            .populate("receivedBy", "name email");

        const freshOrder = await Order.findById(updatedOrder._id);

        res.status(200).json({
            success: true,
            message: "Payment refunded successfully.",
            payment: populatedPayment,
            order: freshOrder
        });
    } catch (error) {
        if (error.statusCode) {
            res.status(error.statusCode);
        }

        throw error;
    } finally {
        await session.endSession();
    }
});

export {
    createPayment,
    getPayments,
    refundPayment
};
