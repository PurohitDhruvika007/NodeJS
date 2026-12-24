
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
            required: [true, "Advertisement title is required"],
            trim: true,
            maxlength: 100
        },

        description: {
            type: String,
            trim: true,
            maxlength: 500,
            default: ""
        },

        mediaUrl: {
            type: String,
            required: true
        },

        mediaPublicId: {
            type: String,
            required: true
        },

        mediaType: {
            type: String,
            enum: ["image", "video"],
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

        isActive: {
            type: Boolean,
            default: true
        },

        // Existing Manager-created advertisements
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },

        // Super Admin-created advertisements
        createdBySuperAdmin: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "SuperAdmin",
            default: null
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
