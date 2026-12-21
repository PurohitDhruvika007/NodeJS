
import mongoose from "mongoose";

const subscriptionSchema = new mongoose.Schema(
    {
        restaurant: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Restaurant",
            required: true,
            index: true
        },

        plan: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "SubscriptionPlan",
            required: true
        },

        startDate: {
            type: Date,
            required: true
        },

        endDate: {
            type: Date,
            required: true
        },

        status: {
            type: String,
            enum: [
                "Pending",
                "Trial",
                "Active",
                "Expired",
                "Cancelled",
                "Suspended"
            ],
            default: "Trial"
        },

        amount: {
            type: Number,
            default: 0,
            min: 0
        },

        currency: {
            type: String,
            default: "INR",
            uppercase: true
        },

        paymentStatus: {
            type: String,
            enum: [
                "Pending",
                "Paid",
                "Failed",
                "Not Required",
                "Refunded"
            ],
            default: "Not Required"
        },

        autoRenew: {
            type: Boolean,
            default: false
        },

        cancelledAt: {
            type: Date,
            default: null
        },

        cancellationReason: {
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

subscriptionSchema.index({ status: 1, endDate: 1 });
subscriptionSchema.index({ restaurant: 1, status: 1 });

const Subscription = mongoose.model(
    "Subscription",
    subscriptionSchema
);

export default Subscription;
