
import asyncHandler from "express-async-handler";
import mongoose from "mongoose";
import Payment from "../models/Payment.js";
import Order from "../models/Order.js";
import { notifyManagers } from "../services/notificationService.js";

const generatePaymentId = () => {
    return `PAY-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;
};

// Create Payment
const createPayment = asyncHandler(async (req, res) => {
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

    if (!idempotencyKey || typeof idempotencyKey !== "string") {
        res.status(400);
        throw new Error("Payment request key is required.");
    }

    if (!["Cash", "UPI", "Card"].includes(method)) {
        res.status(400);
        throw new Error("Invalid payment method.");
    }

    const paymentAmount = Number(amount);

    if (!Number.isFinite(paymentAmount) || paymentAmount <= 0) {
        res.status(400);
        throw new Error("Enter a valid payment amount.");
    }

    // Check duplicate payment request
    const existingPayment = await Payment.findOne({ idempotencyKey });

    if (existingPayment) {
        if (existingPayment.order.toString() !== orderId) {
            res.status(409);
            throw new Error("This payment request key was already used.");
        }

        return res.status(200).json({
            success: true,
            message: "This payment was already recorded.",
            payment: existingPayment
        });
    }

    const mongoSession = await mongoose.startSession();
    let createdPayment;

    try {
        await mongoSession.withTransaction(async () => {

            const order = await Order.findById(orderId).session(mongoSession);

            if (!order) {
                res.status(404);
                throw new Error("Order not found.");
            }

            if (
                req.user.role === "Employee" &&
                order.employee.toString() !== req.user._id.toString()
            ) {
                res.status(403);
                throw new Error("You cannot collect payment for another employee's order.");
            }

            if (order.status === "Cancelled") {
                res.status(400);
                throw new Error("Payment cannot be collected for a cancelled order.");
            }

            // Get successful payments
            const payments = await Payment.find({
                order: order._id,
                status: "Success"
            }).session(mongoSession);

            const alreadyPaid = payments.reduce(
                (total, payment) => total + payment.amount,
                0
            );

            const remaining = Number(
                (order.totalAmount - alreadyPaid).toFixed(2)
            );

            if (remaining <= 0) {
                res.status(400);
                throw new Error("This order is already fully paid.");
            }

            if (paymentAmount > remaining + 0.001) {
                res.status(400);
                throw new Error(`Remaining balance is ₹${remaining}.`);
            }

            // Create payment
            [createdPayment] = await Payment.create(
                [{
                    paymentId: generatePaymentId(),
                    idempotencyKey,
                    order: order._id,
                    receivedBy: req.user._id,
                    amount: Number(paymentAmount.toFixed(2)),
                    method,
                    status: "Success",
                    transactionReference: transactionReference || ""
                }],
                { session: mongoSession }
            );

            // Update order payment status
            const newPaidAmount = Number(
                (alreadyPaid + paymentAmount).toFixed(2)
            );

            order.amountPaid = newPaidAmount;

            order.paymentStatus =
                newPaidAmount >= order.totalAmount - 0.001
                    ? "Paid"
                    : "Partially Paid";

            await order.save({ session: mongoSession });
        });

    } finally {
        await mongoSession.endSession();
    }

    // Notify all active managers after successful transaction
    try {
        await notifyManagers({
            title: "Payment Received",
            message: `Payment of ₹${createdPayment.amount} received for payment ${createdPayment.paymentId}.`,
            type: "Payment",
            relatedId: createdPayment._id
        });

    } catch (error) {
        console.error(
            "Payment notification failed:",
            error.message
        );
    }

    res.status(201).json({
        success: true,
        message: "Payment recorded successfully.",
        payment: createdPayment
    });
});

// Get Payments
const getPayments = asyncHandler(async (req, res) => {
    const filter = {};

    if (req.user.role === "Employee") {
        filter.receivedBy = req.user._id;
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

export {
    createPayment,
    getPayments
};
