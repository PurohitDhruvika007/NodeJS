
import mongoose from "mongoose";

import Notification from "../models/Notification.js";
import User from "../models/User.js";

// --------------------------------------------------
// GET RESTAURANT ID
// --------------------------------------------------

const validateRestaurantId = (restaurantId) => {
    if (
        !restaurantId ||
        !mongoose.Types.ObjectId.isValid(restaurantId)
    ) {
        throw new Error(
            "A valid restaurant ID is required for notifications."
        );
    }

    return restaurantId;
};

// --------------------------------------------------
// CREATE NOTIFICATION
// --------------------------------------------------

export const createNotification = async ({
    recipient,
    title,
    message,
    type,
    relatedId = null,
    restaurantId
}) => {
    validateRestaurantId(restaurantId);

    if (!recipient || !title || !message || !type) {
        throw new Error(
            "Notification recipient, title, message and type are required."
        );
    }

    const user = await User.findOne({
        _id: recipient,
        restaurant: restaurantId,
        isActive: true
    }).select("_id");

    if (!user) {
        throw new Error(
            "Notification recipient does not belong to this restaurant."
        );
    }

    return await Notification.create({
        restaurant: restaurantId,
        recipient: user._id,
        title,
        message,
        type,
        relatedId
    });
};

// --------------------------------------------------
// NOTIFY MANAGERS
// --------------------------------------------------

export const notifyManagers = async ({
    title,
    message,
    type,
    relatedId = null,
    restaurantId
}) => {
    validateRestaurantId(restaurantId);

    if (!title || !message || !type) {
        throw new Error(
            "Notification title, message and type are required."
        );
    }

    const managers = await User.find({
        restaurant: restaurantId,
        role: "Manager",
        isActive: true
    }).select("_id");

    if (managers.length === 0) {
        return [];
    }

    const notifications = managers.map(manager => ({
        restaurant: restaurantId,
        recipient: manager._id,
        title,
        message,
        type,
        relatedId
    }));

    return await Notification.insertMany(notifications);
};

// --------------------------------------------------
// NOTIFY EMPLOYEES
// --------------------------------------------------

export const notifyEmployees = async ({
    title,
    message,
    type,
    relatedId = null,
    restaurantId
}) => {
    validateRestaurantId(restaurantId);

    if (!title || !message || !type) {
        throw new Error(
            "Notification title, message and type are required."
        );
    }

    const employees = await User.find({
        restaurant: restaurantId,
        role: "Employee",
        isActive: true
    }).select("_id");

    if (employees.length === 0) {
        return [];
    }

    const notifications = employees.map(employee => ({
        restaurant: restaurantId,
        recipient: employee._id,
        title,
        message,
        type,
        relatedId
    }));

    return await Notification.insertMany(notifications);
};
