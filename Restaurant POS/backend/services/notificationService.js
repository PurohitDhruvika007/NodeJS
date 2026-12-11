
import Notification from "../models/Notification.js";
import User from "../models/User.js";

export const createNotification = async ({
    recipient,
    title,
    message,
    type,
    relatedId = null
}) => {
    return await Notification.create({
        recipient,
        title,
        message,
        type,
        relatedId
    });
};

export const notifyManagers = async ({
    title,
    message,
    type,
    relatedId = null
}) => {
    if (!title || !message || !type) {
        throw new Error(
            "Notification title, message and type are required."
        );
    }

    const managers = await User.find({
        role: "Manager",
        isActive: true
    }).select("_id");

    if (managers.length === 0) {
        return [];
    }

    const notifications = managers.map(manager => ({
        recipient: manager._id,
        title,
        message,
        type,
        relatedId
    }));

    return await Notification.insertMany(notifications);
};

export const notifyEmployees = async ({
    title,
    message,
    type,
    relatedId = null
}) => {
    if (!title || !message || !type) {
        throw new Error(
            "Notification title, message and type are required."
        );
    }

    const employees = await User.find({
        role: "Employee",
        isActive: true
    }).select("_id");

    if (employees.length === 0) {
        return [];
    }

    const notifications = employees.map(employee => ({
        recipient: employee._id,
        title,
        message,
        type,
        relatedId
    }));

    return await Notification.insertMany(notifications);
};
