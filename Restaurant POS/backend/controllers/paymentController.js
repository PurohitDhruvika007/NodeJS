
import asyncHandler from "express-async-handler";
import mongoose from "mongoose";
import crypto from "crypto";

import Payment from "../models/Payment.js";
import Order from "../models/Order.js";
import Table from "../models/Table.js";
import WaitingList from "../models/WaitingList.js";

import { notifyManagers } from "../services/notificationService.js";
import { createInvoiceForOrder } from "./invoiceController.js";

const generatePaymentId = () => {
    return `PAY-${Date.now()}-${crypto.randomBytes(4).toString("hex")}`;
};

const checkEmployeeOrderAccess = (order, user) => {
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
};

const notifyPayment = async (title, message, relatedId) => {
    try {
        await notifyManagers({
            title,
            message,
            type: "Payment",
            relatedId
        });
    } catch (error) {
        console.error("Payment notification error:", error.message);
    }
};

// Release table only when no other active unpaid order exists.
// Assign the earliest suitable waiting customer when possible.
const releaseTableAfterPayment = async (tableId, session) => {
    const activeOrders = await Order.find({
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

    const table = await Table.findById(tableId).session(session);

    if (!table || !table.isActive || table.status === "Cleaning") {
        return {
            released: false,
            assignedWaitingCustomer: null
        };
    }

    const waitingCustomers = await WaitingList.find({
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

// Create full payment
export const createPayment = asyncHandler(async (req, res) => {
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

    if (!idempotencyKey || !String(idempotencyKey).trim()) {
        res.status(400);
        throw new Error("Idempotency key is required.");
    }

    if (!["Cash", "UPI", "Card"].includes(method)) {
        res.status(400);
        throw new Error("Invalid payment method.");
    }

    const paymentAmount = Number(amount);

    if (!Number.isFinite(paymentAmount) || paymentAmount <= 0) {
        res.status(400);
        throw new Error("Valid payment amount is required.");
    }

    // Idempotency: return an already processed payment safely.
    const existingPayment = await Payment.findOne({
        idempotencyKey
    });

    if (existingPayment) {
        const existingOrder = await Order.findById(
            existingPayment.order
        );

        if (existingOrder) {
            checkEmployeeOrderAccess(existingOrder, req.user);

            const invoice = await createInvoiceForOrder({
                orderId: existingOrder._id,
                paymentId: existingPayment._id,
                generatedBy: existingPayment.receivedBy
            });

            const populatedPayment = await Payment.findById(
                existingPayment._id
            )
                .populate("order")
                .populate("receivedBy", "name email");

            return res.status(200).json({
                success: true,
                message: "Payment already processed.",
                payment: populatedPayment,
                order: existingOrder,
                invoice
            });
        }
    }

    const mongoSession = await mongoose.startSession();

    let createdPayment;
    let updatedOrder;
    let tableResult = {
        released: false,
        assignedWaitingCustomer: null
    };

    try {
        await mongoSession.withTransaction(async () => {
            const duplicate = await Payment.findOne({
                idempotencyKey
            }).session(mongoSession);

            if (duplicate) {
                createdPayment = duplicate;
                updatedOrder = await Order.findById(
                    duplicate.order
                ).session(mongoSession);

                return;
            }

            const order = await Order.findById(orderId)
                .session(mongoSession);

            if (!order) {
                const error = new Error("Order not found.");
                error.statusCode = 404;
                throw error;
            }

            checkEmployeeOrderAccess(order, req.user);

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
                order: order._id
            }).session(mongoSession);

            if (existingOrderPayment) {
                const error = new Error(
                    "This order has already been paid."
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

            if (order.paymentStatus !== "Unpaid") {
                const error = new Error(
                    "This order is not available for payment."
                );
                error.statusCode = 400;
                throw error;
            }

            const payment = new Payment({
                paymentId: generatePaymentId(),
                idempotencyKey: String(idempotencyKey).trim(),
                order: order._id,
                receivedBy: req.user._id,
                amount: totalAmount,
                method,
                status: "Success",
                transactionReference
            });

            await payment.save({
                session: mongoSession
            });

            order.amountPaid = totalAmount;
            order.paymentStatus = "Paid";

            await order.save({
                session: mongoSession
            });

            tableResult = await releaseTableAfterPayment(
                order.table,
                mongoSession
            );

            createdPayment = payment;
            updatedOrder = order;
        });

        if (!createdPayment || !updatedOrder) {
            throw new Error("Payment could not be processed.");
        }

        // Create invoice after payment transaction commits.
        // If invoice creation fails, retrying with the same
        // idempotency key will attempt invoice creation again.
        const invoice = await createInvoiceForOrder({
            orderId: updatedOrder._id,
            paymentId: createdPayment._id,
            generatedBy: req.user._id
        });

        await notifyPayment(
            "Payment Received",
            `Full payment of Rs. ${paymentAmount.toFixed(2)} received for order ${updatedOrder.orderId}.`,
            updatedOrder._id
        );

        const populatedPayment = await Payment.findById(
            createdPayment._id
        )
            .populate("order")
            .populate("receivedBy", "name email");

        const freshOrder = await Order.findById(updatedOrder._id)
            .populate("employee", "name email")
            .populate("table");

        return res.status(201).json({
            success: true,
            message: "Full payment received and invoice generated successfully.",
            payment: populatedPayment,
            order: freshOrder,
            invoice,
            tableReleased: tableResult.released,
            assignedWaitingCustomer:
                tableResult.assignedWaitingCustomer
        });
    } catch (error) {
        if (error.code === 11000) {
            const duplicate = await Payment.findOne({
                idempotencyKey
            });

            if (duplicate) {
                const order = await Order.findById(duplicate.order);

                if (order) {
                    checkEmployeeOrderAccess(order, req.user);

                    const invoice = await createInvoiceForOrder({
                        orderId: order._id,
                        paymentId: duplicate._id,
                        generatedBy: duplicate.receivedBy
                    });

                    return res.status(200).json({
                        success: true,
                        message: "Payment already processed.",
                        payment: duplicate,
                        order,
                        invoice
                    });
                }
            }
        }

        throw error;
    } finally {
        await mongoSession.endSession();
    }
});
