
import mongoose from "mongoose";

const superAdminNotificationSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: [true, "Notification title is required."],
            trim: true,
            maxlength: 100
        },

        message: {
            type: String,
            required: [true, "Notification message is required."],
            trim: true,
            maxlength: 1000
        },

        type: {
            type: String,
            enum: [
                "Restaurant",
                "Subscription",
                "Payment",
                "System",
                "Other"
            ],
            default: "Other"
        },

        isRead: {
            type: Boolean,
            default: false
        },

        readAt: {
            type: Date,
            default: null
        },

        restaurant: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Restaurant",
            default: null
        },

        relatedId: {
            type: mongoose.Schema.Types.ObjectId,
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

// Notification listing index
superAdminNotificationSchema.index({
    isRead: 1,
    createdAt: -1
});

// Prevent repeated notifications for the same event.
superAdminNotificationSchema.index(
    {
        restaurant: 1,
        relatedId: 1,
        type: 1,
        title: 1
    },
    {
        unique: true,
        partialFilterExpression: {
            relatedId: { $type: "objectId" }
        }
    }
);

const SuperAdminNotification = mongoose.model(
    "SuperAdminNotification",
    superAdminNotificationSchema
);

export default SuperAdminNotification;
