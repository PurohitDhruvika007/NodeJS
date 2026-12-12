
import mongoose from "mongoose";

const paymentSchema = new mongoose.Schema(
    {
        paymentId: {
            type: String,
            required: true,
            unique: true,
            trim: true
        },

        idempotencyKey: {
            type: String,
            required: true,
            unique: true,
            trim: true
        },

        order: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Order",
            required: true,
            unique: true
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
            enum: ["Success"],
            default: "Success",
            required: true
        },

        transactionReference: {
            type: String,
            default: "",
            trim: true
        }
    },
    { timestamps: true }
);

paymentSchema.index({ createdAt: -1 });

const Payment = mongoose.model("Payment", paymentSchema);

export default Payment;
