
import asyncHandler from "express-async-handler";
import Notification from "../models/Notification.js";

// Get logged-in user's notifications
export const getNotifications = asyncHandler(async (req, res) => {
    const notifications = await Notification.find({
        recipient: req.user._id
    }).sort({ createdAt: -1 });

    res.status(200).json({
        success: true,
        count: notifications.length,
        notifications
    });
});

// Get unread notification count
export const getUnreadNotificationCount = asyncHandler(async (req, res) => {
    const count = await Notification.countDocuments({
        recipient: req.user._id,
        isRead: false
    });

    res.status(200).json({
        success: true,
        unreadCount: count
    });
});

// Mark notification as read
export const markNotificationAsRead = asyncHandler(async (req, res) => {
    const notification = await Notification.findOne({
        _id: req.params.id,
        recipient: req.user._id
    });

    if (!notification) {
        res.status(404);
        throw new Error("Notification not found.");
    }

    notification.isRead = true;

    await notification.save();

    res.status(200).json({
        success: true,
        message: "Notification marked as read.",
        notification
    });
});

// Mark all notifications as read
export const markAllNotificationsAsRead = asyncHandler(async (req, res) => {
    await Notification.updateMany(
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
        message: "All notifications marked as read."
    });
});

// Delete notification
export const deleteNotification = asyncHandler(async (req, res) => {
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
});
