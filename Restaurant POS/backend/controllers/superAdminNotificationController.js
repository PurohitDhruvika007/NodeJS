
import asyncHandler from "express-async-handler";
import mongoose from "mongoose";

import SuperAdminNotification from "../models/SuperAdminNotification.js";

// @desc Get all Super Admin notifications
// @route GET /api/super-admin/notifications
export const getSuperAdminNotifications = asyncHandler(async (req, res) => {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));
    const skip = (page - 1) * limit;

    const filter = {};

    if (req.query.isRead !== undefined) {
        if (!["true", "false"].includes(req.query.isRead)) {
            res.status(400);
            throw new Error("Invalid notification read status.");
        }

        filter.isRead = req.query.isRead === "true";
    }

    if (req.query.type) {
        filter.type = req.query.type;
    }

    const [notifications, total, unreadCount] = await Promise.all([
        SuperAdminNotification.find(filter)
            .populate("restaurant", "restaurantName")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean(),

        SuperAdminNotification.countDocuments(filter),

        SuperAdminNotification.countDocuments({
            isRead: false
        })
    ]);

    res.status(200).json({
        success: true,
        notifications,
        unreadCount,
        pagination: {
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit)
        }
    });
});

// @desc Get unread notification count
// @route GET /api/super-admin/notifications/unread-count
export const getSuperAdminUnreadCount = asyncHandler(async (req, res) => {
    const unreadCount = await SuperAdminNotification.countDocuments({
        isRead: false
    });

    res.status(200).json({
        success: true,
        unreadCount
    });
});

// @desc Create notification
// @route POST /api/super-admin/notifications
export const createSuperAdminNotification = asyncHandler(async (req, res) => {
    const { title, message, type, restaurant } = req.body;

    if (restaurant && !mongoose.Types.ObjectId.isValid(restaurant)) {
        res.status(400);
        throw new Error("Invalid restaurant ID.");
    }

    const notification = await SuperAdminNotification.create({
        title,
        message,
        type,
        restaurant: restaurant || null,
        createdBy: req.superAdmin._id
    });

    res.status(201).json({
        success: true,
        message: "Notification created successfully.",
        notification
    });
});

// @desc Mark notification as read
// @route PATCH /api/super-admin/notifications/:id/read
export const markSuperAdminNotificationRead = asyncHandler(
    async (req, res) => {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            res.status(400);
            throw new Error("Invalid notification ID.");
        }

        const notification = await SuperAdminNotification.findById(id);

        if (!notification) {
            res.status(404);
            throw new Error("Notification not found.");
        }

        notification.isRead = true;
        notification.readAt = new Date();

        await notification.save();

        res.status(200).json({
            success: true,
            message: "Notification marked as read.",
            notification
        });
    }
);

// @desc Mark all notifications as read
// @route PATCH /api/super-admin/notifications/read-all
export const markAllSuperAdminNotificationsRead = asyncHandler(
    async (req, res) => {
        await SuperAdminNotification.updateMany(
            { isRead: false },
            {
                $set: {
                    isRead: true,
                    readAt: new Date()
                }
            }
        );

        res.status(200).json({
            success: true,
            message: "All notifications marked as read."
        });
    }
);

// @desc Delete notification
// @route DELETE /api/super-admin/notifications/:id
export const deleteSuperAdminNotification = asyncHandler(
    async (req, res) => {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            res.status(400);
            throw new Error("Invalid notification ID.");
        }

        const notification = await SuperAdminNotification.findById(id);

        if (!notification) {
            res.status(404);
            throw new Error("Notification not found.");
        }

        await notification.deleteOne();

        res.status(200).json({
            success: true,
            message: "Notification deleted successfully."
        });
    }
);
