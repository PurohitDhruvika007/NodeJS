import mongoose from "mongoose";

const restaurantSettingsSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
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
            trim: true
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
        }
    },
    { timestamps: true }
);

const RestaurantSettings = mongoose.model(
    "RestaurantSettings",
    restaurantSettingsSchema
);

export default RestaurantSettings;