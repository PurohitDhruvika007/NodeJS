
import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
    {
        restaurant: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Restaurant",
            required: true,
            index: true
        },
        recipient: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        title: {
            type: String,
            required: true,
            trim: true
        },
        message: {
            type: String,
            required: true,
            trim: true
        },
        type: {
            type: String,
            enum: [
                "New Order",
                "Order Status",
                "Waiting List",
                "Payment",
                "System"
            ],
            required: true
        },
        relatedId: {
            type: mongoose.Schema.Types.ObjectId,
            default: null
        },
        dedupeKey: {
            type: String,
            default: undefined
        },
        isRead: {
            type: Boolean,
            default: false
        }
    },
    { timestamps: true }
);

notificationSchema.index({
    restaurant: 1,
    recipient: 1,
    isRead: 1,
    createdAt: -1
});

notificationSchema.index({
    restaurant: 1,
    createdAt: -1
});

notificationSchema.index(
    { dedupeKey: 1 },
    {
        unique: true,
        sparse: true
    }
);

const Notification = mongoose.model(
    "Notification",
    notificationSchema
);

export default Notification;
