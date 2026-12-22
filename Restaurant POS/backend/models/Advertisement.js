
import mongoose from "mongoose";

const advertisementSchema = new mongoose.Schema(
    {
        restaurant: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Restaurant",
            default: null,
            index: true
        },

        title: {
            type: String,
            required: true,
            trim: true,
            maxlength: 100
        },

        description: {
            type: String,
            default: "",
            trim: true,
            maxlength: 500
        },

        mediaUrl: {
            type: String,
            required: true,
            trim: true
        },

        mediaPublicId: {
            type: String,
            required: true,
            trim: true
        },

        mediaType: {
            type: String,
            enum: ["image", "video"],
            required: true
        },

        startDate: {
            type: Date,
            default: null
        },

        endDate: {
            type: Date,
            default: null
        },

        isActive: {
            type: Boolean,
            default: true
        },

        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        }
    },
    {
        timestamps: true
    }
);

advertisementSchema.index({
    restaurant: 1,
    isActive: 1,
    startDate: 1,
    endDate: 1
});

const Advertisement = mongoose.model(
    "Advertisement",
    advertisementSchema
);

export default Advertisement;
