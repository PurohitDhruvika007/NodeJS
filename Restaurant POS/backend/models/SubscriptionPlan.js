
import mongoose from "mongoose";

const subscriptionPlanSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, "Plan name is required."],
            trim: true,
            unique: true,
            maxlength: 100
        },

        description: {
            type: String,
            trim: true,
            default: ""
        },

        durationMonths: {
            type: Number,
            min: 0,
            max: 12,
            default: 0
        },

        trialDays: {
            type: Number,
            default: 0,
            min: 0
        },

        price: {
            type: Number,
            required: [true, "Plan price is required."],
            min: 0,
            default: 0
        },

        currency: {
            type: String,
            default: "INR",
            uppercase: true,
            trim: true
        },

        features: {
            type: [String],
            default: []
        },

        maxUsers: {
            type: Number,
            default: 0,
            min: 0
        },

        isTrialPlan: {
            type: Boolean,
            default: false
        },

        isActive: {
            type: Boolean,
            default: true
        }
    },
    {
        timestamps: true
    }
);

subscriptionPlanSchema.index({ isActive: 1 });

const SubscriptionPlan = mongoose.model(
    "SubscriptionPlan",
    subscriptionPlanSchema
);

export default SubscriptionPlan;
