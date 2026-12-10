
import asyncHandler from "express-async-handler";
import mongoose from "mongoose";
import crypto from "crypto";

import Payment from "../models/Payment.js";
import Order from "../models/Order.js";
import { notifyManagers } from "../services/notificationService.js";

const generatePaymentId = () => {
    return `PAY-${Date.now()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
};

const checkEmployeeOrderAccess = async (orderId, user) => {
    if (user.role !== "Employee") return;

    const order = await Order.findById(orderId).select("employee");

    if (
        !order ||
        order.employee.toString() !== user._id.toString()
    ) {
        const error = new Error(
            "You cannot access another employee's payment."
        );
        error.statusCode = 403;
        throw error;
    }
};

const returnExistingPayment = async (payment, orderId, req, res) => {
    if (payment.order.toString() !== orderId.toString()) {
        return res.status(409).json({
            success: false,
            message: "This payment request key was already used."
        });
    }

    await checkEmployeeOrderAccess(payment.order, req.user);

    return res.status(200).json({
        success: true,
        message: "This payment was already recorded.",
        payment
    });
};

// Create Payment
export const createPayment = asyncHandler(async (req, res) => {
    const {
        orderId,
        amount,
        method,
        transactionReference,
        idempotencyKey
    } = req.body;

    if (!mongoose.Types.ObjectId.isValid(orderId)) {
        res.status(400);
        throw new Error("Invalid order ID.");
    }

    if (
        typeof idempotencyKey !== "string" ||
        !idempotencyKey.trim()
    ) {
        res.status(400);
        throw new Error("Payment request key is required.");
    }

    if (!["Cash", "UPI", "Card"].includes(method)) {
        res.status(400);
        throw new Error("Invalid payment method.");
    }

    const rawAmount = Number(amount);

    if (!Number.isFinite(rawAmount) || rawAmount <= 0) {
        res.status(400);
        throw new Error("Enter a valid payment amount.");
    }

    const paymentAmount = Number(rawAmount.toFixed(2));
    const key = idempotencyKey.trim();

    if (key.length > 150) {
        res.status(400);
        throw new Error("Payment request key is too long.");
    }

    const existingPayment = await Payment.findOne({
        idempotencyKey: key
    });

    if (existingPayment) {
        return returnExistingPayment(
            existingPayment,
            orderId,
            req,
            res
        );
    }

    const mongoSession = await mongoose.startSession();

    let createdPayment;

    try {
        await mongoSession.withTransaction(async () => {
            const order = await Order.findById(orderId)
                .session(mongoSession);

            if (!order) {
                res.status(404);
                throw new Error("Order not found.");
            }

            if (
                req.user.role === "Employee" &&
                order.employee.toString() !== req.user._id.toString()
            ) {
                res.status(403);
                throw new Error(
                    "You cannot collect payment for another employee's order."
                );
            }

            if (order.status === "Cancelled") {
                res.status(400);
                throw new Error(
                    "Payment cannot be collected for a cancelled order."
                );
            }

            const totalAmount = Number(order.totalAmount);

            if (!Number.isFinite(totalAmount) || totalAmount <= 0) {
                res.status(400);
                throw new Error("Invalid order total amount.");
            }

            const successfulPayments = await Payment.find({
                order: order._id,
                status: "Success"
            }).session(mongoSession);

            const alreadyPaid = Number(
                successfulPayments.reduce(
                    (total, payment) => total + payment.amount,
                    0
                ).toFixed(2)
            );

            const remaining = Number(
                (totalAmount - alreadyPaid).toFixed(2)
            );

            if (remaining <= 0) {
                res.status(400);
                throw new Error("This order is already fully paid.");
            }

            if (paymentAmount > remaining + 0.001) {
                res.status(400);
                throw new Error(
                    `Remaining balance is ₹${remaining.toFixed(2)}.`
                );
            }

            [createdPayment] = await Payment.create(
                [
                    {
                        paymentId: generatePaymentId(),
                        idempotencyKey: key,
                        order: order._id,
                        receivedBy: req.user._id,
                        amount: paymentAmount,
                        method,
                        status: "Success",
                        transactionReference:
                            typeof transactionReference === "string"
                                ? transactionReference.trim()
                                : ""
                    }
                ],
                { session: mongoSession }
            );

            const newPaidAmount = Number(
                (alreadyPaid + paymentAmount).toFixed(2)
            );

            order.amountPaid = newPaidAmount;

            order.paymentStatus =
                newPaidAmount >= totalAmount - 0.001
                    ? "Paid"
                    : "Partially Paid";

            await order.save({ session: mongoSession });
        });
    } catch (error) {
        if (error.code === 11000) {
            const duplicate = await Payment.findOne({
                idempotencyKey: key
            });

            if (duplicate) {
                return returnExistingPayment(
                    duplicate,
                    orderId,
                    req,
                    res
                );
            }
        }

        throw error;
    } finally {
        await mongoSession.endSession();
    }

    try {
        await notifyManagers({
            title: "Payment Received",
            message: `Payment of ₹${createdPayment.amount} received for payment ${createdPayment.paymentId}.`,
            type: "Payment",
            relatedId: createdPayment._id
        });
    } catch (error) {
        console.error("Payment notification failed:", error.message);
    }

    res.status(201).json({
        success: true,
        message: "Payment recorded successfully.",
        payment: createdPayment
    });
});

// Get Payments
export const getPayments = asyncHandler(async (req, res) => {
    const filter = {};

    if (req.user.role === "Employee") {
        filter.receivedBy = req.user._id;
    }

    if (req.query.status) {
        if (!["Success", "Failed", "Refunded"].includes(req.query.status)) {
            res.status(400);
            throw new Error("Invalid payment status.");
        }

        filter.status = req.query.status;
    }

    if (req.query.method) {
        if (!["Cash", "UPI", "Card"].includes(req.query.method)) {
            res.status(400);
            throw new Error("Invalid payment method.");
        }

        filter.method = req.query.method;
    }

    if (req.query.orderId) {
        if (!mongoose.Types.ObjectId.isValid(req.query.orderId)) {
            res.status(400);
            throw new Error("Invalid order ID.");
        }

        filter.order = req.query.orderId;
    }

    const payments = await Payment.find(filter)
        .populate("order", "orderId totalAmount amountPaid paymentStatus")
        .populate("receivedBy", "name email")
        .sort({ createdAt: -1 });

    res.status(200).json({
        success: true,
        count: payments.length,
        payments
    });
});

// Full Refund Only
export const refundPayment = asyncHandler(async (req, res) => {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400);
        throw new Error("Invalid payment ID.");
    }

    if (req.user.role !== "Manager") {
        res.status(403);
        throw new Error("Only managers can refund payments.");
    }

    const mongoSession = await mongoose.startSession();

    let refundedPayment;
    let updatedOrder;

    try {
        await mongoSession.withTransaction(async () => {
            const originalPayment = await Payment.findById(id)
                .session(mongoSession);

            if (!originalPayment) {
                res.status(404);
                throw new Error("Payment not found.");
            }

            if (originalPayment.status !== "Success") {
                res.status(400);
                throw new Error(
                    "Only successful payments can be refunded."
                );
            }

            const order = await Order.findById(originalPayment.order)
                .session(mongoSession);

            if (!order) {
                res.status(404);
                throw new Error("Related order not found.");
            }

            refundedPayment = await Payment.findOneAndUpdate(
                {
                    _id: id,
                    status: "Success"
                },
                {
                    $set: {
                        status: "Refunded",
                        refundAt: new Date()
                    }
                },
                {
                    new: true,
                    runValidators: true,
                    session: mongoSession
                }
            );

            if (!refundedPayment) {
                res.status(409);
                throw new Error(
                    "This payment has already been refunded or changed."
                );
            }

            const successfulPayments = await Payment.find({
                order: order._id,
                status: "Success"
            }).session(mongoSession);

            const refundedPayments = await Payment.find({
                order: order._id,
                status: "Refunded"
            }).session(mongoSession);

            const netPaid = Number(
                successfulPayments.reduce(
                    (total, payment) => total + payment.amount,
                    0
                ).toFixed(2)
            );

            order.amountPaid = netPaid;

            if (netPaid <= 0 && refundedPayments.length > 0) {
                order.paymentStatus = "Refunded";
            } else if (netPaid >= order.totalAmount - 0.001) {
                order.paymentStatus = "Paid";
            } else if (netPaid > 0) {
                order.paymentStatus = "Partially Paid";
            } else {
                order.paymentStatus = "Unpaid";
            }

            await order.save({ session: mongoSession });

            updatedOrder = order;
        });
    } finally {
        await mongoSession.endSession();
    }

    try {
        await notifyManagers({
            title: "Payment Refunded",
            message: `Payment ${refundedPayment.paymentId} of ₹${refundedPayment.amount} has been refunded.`,
            type: "Payment",
            relatedId: refundedPayment._id
        });
    } catch (error) {
        console.error("Refund notification failed:", error.message);
    }

    res.status(200).json({
        success: true,
        message: "Payment refund recorded successfully.",
        payment: refundedPayment,
        orderPaymentStatus: updatedOrder.paymentStatus,
        remainingPaidAmount: updatedOrder.amountPaid
    });
});
