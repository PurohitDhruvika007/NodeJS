
import asyncHandler from "express-async-handler";
import mongoose from "mongoose";
import Notification from "../models/Notification.js";

// --------------------------------------------------
// GET RESTAURANT ID
// --------------------------------------------------

const getRestaurantId = (req) => {
    const restaurantId =
        req.user?.restaurant?._id ||
        req.user?.restaurant;

    if (
        !restaurantId ||
        !mongoose.Types.ObjectId.isValid(restaurantId)
    ) {
        const error = new Error(
            "Your account is not linked to a valid restaurant."
        );
        error.statusCode = 403;
        throw error;
    }

    return restaurantId;
};

// --------------------------------------------------
// VALIDATE NOTIFICATION ID
// --------------------------------------------------

const validateNotificationId = (id) => {
    if (!mongoose.Types.ObjectId.isValid(id)) {
        const error = new Error("Invalid notification ID.");
        error.statusCode = 400;
        throw error;
    }
};

// --------------------------------------------------
// GET NOTIFICATIONS
// --------------------------------------------------

export const getNotifications = asyncHandler(
    async (req, res) => {
        const restaurantId = getRestaurantId(req);

        const notifications = await Notification.find({
            restaurant: restaurantId,
            recipient: req.user._id
        })
            .sort({ createdAt: -1 })
            .lean();

        res.status(200).json({
            success: true,
            count: notifications.length,
            notifications
        });
    }
);

// --------------------------------------------------
// GET UNREAD NOTIFICATION COUNT
// --------------------------------------------------

export const getUnreadNotificationCount = asyncHandler(
    async (req, res) => {
        const restaurantId = getRestaurantId(req);

        const unreadCount = await Notification.countDocuments({
            restaurant: restaurantId,
            recipient: req.user._id,
            isRead: false
        });

        res.status(200).json({
            success: true,
            unreadCount
        });
    }
);

// --------------------------------------------------
// MARK NOTIFICATION AS READ
// --------------------------------------------------

export const markNotificationAsRead = asyncHandler(
    async (req, res) => {
        const restaurantId = getRestaurantId(req);

        validateNotificationId(req.params.id);

        const notification = await Notification.findOneAndUpdate(
            {
                _id: req.params.id,
                restaurant: restaurantId,
                recipient: req.user._id
            },
            {
                $set: {
                    isRead: true
                }
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!notification) {
            res.status(404);
            throw new Error("Notification not found.");
        }

        res.status(200).json({
            success: true,
            message: "Notification marked as read.",
            notification
        });
    }
);

// --------------------------------------------------
// MARK ALL NOTIFICATIONS AS READ
// --------------------------------------------------

export const markAllNotificationsAsRead = asyncHandler(
    async (req, res) => {
        const restaurantId = getRestaurantId(req);

        const result = await Notification.updateMany(
            {
                restaurant: restaurantId,
                recipient: req.user._id,
                isRead: false
            },
            {
                $set: {
                    isRead: true
                }
            }
        );

        res.status(200).json({
            success: true,
            message: "All notifications marked as read.",
            modifiedCount: result.modifiedCount
        });
    }
);

// --------------------------------------------------
// DELETE NOTIFICATION
// --------------------------------------------------

export const deleteNotification = asyncHandler(
    async (req, res) => {
        const restaurantId = getRestaurantId(req);

        validateNotificationId(req.params.id);

        const notification = await Notification.findOneAndDelete({
            _id: req.params.id,
            restaurant: restaurantId,
            recipient: req.user._id
        });

        if (!notification) {
            res.status(404);
            throw new Error("Notification not found.");
        }

        res.status(200).json({
            success: true,
            message: "Notification deleted successfully."
        });
    }
);
