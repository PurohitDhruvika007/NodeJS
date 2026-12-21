
import mongoose from "mongoose";

const restaurantSchema = new mongoose.Schema(
    {
        restaurantName: {
            type: String,
            required: [true, "Restaurant name is required."],
            trim: true,
            minlength: 2,
            maxlength: 100
        },

        ownerName: {
            type: String,
            required: [true, "Owner name is required."],
            trim: true,
            minlength: 2,
            maxlength: 100
        },

        email: {
            type: String,
            required: [true, "Restaurant email is required."],
            lowercase: true,
            trim: true
        },

        phone: {
            type: String,
            required: [true, "Phone number is required."],
            trim: true,
            match: [/^[0-9]{10}$/, "Phone number must contain exactly 10 digits."]
        },

        address: {
            type: String,
            trim: true,
            default: ""
        },

        city: {
            type: String,
            trim: true,
            default: ""
        },

        state: {
            type: String,
            trim: true,
            default: ""
        },

        country: {
            type: String,
            trim: true,
            default: "India"
        },

        pincode: {
            type: String,
            trim: true,
            default: ""
        },

        logo: {
            type: String,
            default: ""
        },

        status: {
            type: String,
            enum: ["Pending", "Active", "Suspended", "Inactive"],
            default: "Pending"
        },

        isActive: {
            type: Boolean,
            default: true
        },

        registrationDate: {
            type: Date,
            default: Date.now
        },

        trialStartDate: {
            type: Date,
            default: null
        },

        trialEndDate: {
            type: Date,
            default: null
        },

        currentSubscription: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Subscription",
            default: null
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

restaurantSchema.index({ email: 1 }, { unique: true });

restaurantSchema.index({ status: 1, isActive: 1 });

const Restaurant = mongoose.model(
    "Restaurant",
    restaurantSchema
);

export default Restaurant;
