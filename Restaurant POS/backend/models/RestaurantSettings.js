
import mongoose from "mongoose";

const DAYS = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday"
];

const restaurantSettingsSchema = new mongoose.Schema(
    {
        restaurant: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Restaurant",
            required: true,
            unique: true,
            index: true
        },

        name: {
            type: String,
            required: true,
            trim: true,
            maxlength: 100
        },

        logo: {
            type: String,
            default: ""
        },

        logoPublicId: {
            type: String,
            default: ""
        },

        address: {
            type: String,
            required: true,
            trim: true,
            maxlength: 500
        },

        phone: {
            type: String,
            required: true,
            trim: true
        },

        email: {
            type: String,
            default: "",
            trim: true,
            lowercase: true
        },

        gstin: {
            type: String,
            default: "",
            trim: true,
            uppercase: true
        },

        openTime: {
            type: String,
            required: true,
            default: "09:00"
        },

        closeTime: {
            type: String,
            required: true,
            default: "22:00"
        },

        operatingDays: {
            type: [{
                type: String,
                enum: DAYS
            }],
            default: DAYS
        },

        timezone: {
            type: String,
            default: "Asia/Kolkata",
            trim: true
        },

        superAdminRestaurantId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Restaurant",
            default: null
        }
    },
    {
        timestamps: true
    }
);

const RestaurantSettings = mongoose.model(
    "RestaurantSettings",
    restaurantSettingsSchema
);

export default RestaurantSettings;
