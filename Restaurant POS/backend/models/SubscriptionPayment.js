
import mongoose from "mongoose";

const subscriptionPaymentSchema = new mongoose.Schema(
    {
        paymentId: {
            type: String,
            required: true,
            trim: true
        },

        restaurant: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Restaurant",
            required: true,
            index: true
        },

        subscription: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Subscription",
            required: true,
            index: true
        },

        plan: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "SubscriptionPlan",
            required: true
        },

        amount: {
            type: Number,
            required: true,
            min: 0
        },

        currency: {
            type: String,
            default: "INR",
            uppercase: true
        },

        paymentMethod: {
            type: String,
            enum: [
                "UPI",
                "Card",
                "Net Banking",
                "Cash",
                "Other"
            ],
            default: "Other"
        },

        transactionId: {
            type: String,
            trim: true,
            default: ""
        },

        paymentGateway: {
            type: String,
            trim: true,
            default: ""
        },

        status: {
            type: String,
            enum: [
                "Pending",
                "Success",
                "Failed",
                "Refunded"
            ],
            default: "Pending"
        },

        paidAt: {
            type: Date,
            default: null
        },

        notes: {
            type: String,
            trim: true,
            default: ""
        },

        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "SuperAdmin",
            default: null
        }
    },
    {
        timestamps: true
    }
);

subscriptionPaymentSchema.index(
    { restaurant: 1, paymentId: 1 },
    { unique: true }
);

subscriptionPaymentSchema.index({
    restaurant: 1,
    status: 1,
    createdAt: -1
});

subscriptionPaymentSchema.index({
    restaurant: 1,
    subscription: 1,
    createdAt: -1
});

const SubscriptionPayment = mongoose.model(
    "SubscriptionPayment",
    subscriptionPaymentSchema
);

export default SubscriptionPayment;
