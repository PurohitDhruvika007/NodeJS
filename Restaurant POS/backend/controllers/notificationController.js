
import asyncHandler from "express-async-handler";
import mongoose from "mongoose";

import Notification from "../models/Notification.js";

const validateNotificationId = (id) => {
    if (!mongoose.Types.ObjectId.isValid(id)) {
        const error = new Error("Invalid notification ID.");
        error.statusCode = 400;
        throw error;
    }
};

// Get logged-in user's notifications
export const getNotifications = asyncHandler(async (req, res) => {
    const notifications = await Notification.find({
        recipient: req.user._id
    })
        .sort({ createdAt: -1 })
        .lean();

    res.status(200).json({
        success: true,
        count: notifications.length,
        notifications
    });
});

// Get unread notification count
export const getUnreadNotificationCount = asyncHandler(
    async (req, res) => {
        const unreadCount = await Notification.countDocuments({
            recipient: req.user._id,
            isRead: false
        });

        res.status(200).json({
            success: true,
            unreadCount
        });
    }
);

// Mark one notification as read
export const markNotificationAsRead = asyncHandler(
    async (req, res) => {
        validateNotificationId(req.params.id);

        const notification = await Notification.findOneAndUpdate(
            {
                _id: req.params.id,
                recipient: req.user._id
            },
            {
                $set: { isRead: true }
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

// Mark all notifications as read
export const markAllNotificationsAsRead = asyncHandler(
    async (req, res) => {
        const result = await Notification.updateMany(
            {
                recipient: req.user._id,
                isRead: false
            },
            {
                $set: { isRead: true }
            }
        );

        res.status(200).json({
            success: true,
            message: "All notifications marked as read.",
            modifiedCount: result.modifiedCount
        });
    }
);

// Delete one notification
export const deleteNotification = asyncHandler(
    async (req, res) => {
        validateNotificationId(req.params.id);

        const notification = await Notification.findOneAndDelete({
            _id: req.params.id,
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
