
import mongoose from "mongoose";

const paymentSchema = new mongoose.Schema(
    {
        restaurant: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Restaurant",
            required: true,
            index: true
        },

        paymentId: {
            type: String,
            required: true,
            trim: true
        },

        idempotencyKey: {
            type: String,
            required: true,
            trim: true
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

paymentSchema.index(
    { restaurant: 1, paymentId: 1 },
    { unique: true }
);

paymentSchema.index(
    { restaurant: 1, idempotencyKey: 1 },
    { unique: true }
);

paymentSchema.index(
    { restaurant: 1, order: 1 },
    { unique: true }
);

paymentSchema.index({ restaurant: 1, createdAt: -1 });

const Payment = mongoose.model("Payment", paymentSchema);

export default Payment;
