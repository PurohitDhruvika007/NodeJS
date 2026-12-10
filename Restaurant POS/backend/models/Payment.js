
import mongoose from "mongoose";

const paymentSchema = new mongoose.Schema(
    {
        paymentId: {
            type: String,
            required: true,
            unique: true
        },
        idempotencyKey: {
            type: String,
            required: true,
            unique: true
        },
        order: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Order",
            required: true
        },
        receivedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        amount: {
            type: Number,
            required: true,
            min: 0.01
        },
        method: {
            type: String,
            enum: ["Cash", "UPI", "Card"],
            required: true
        },
        status: {
            type: String,
            enum: ["Success", "Failed", "Refunded"],
            default: "Success"
        },
        transactionReference: {
            type: String,
            default: ""
        },
        refundAt: {
            type: Date,
            default: null
        }
    },
    { timestamps: true }
);

const Payment = mongoose.model("Payment", paymentSchema);

export default Payment;
