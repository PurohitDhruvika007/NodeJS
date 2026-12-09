
import Notification from "../models/Notification.js";
import User from "../models/User.js";

// Create notification for a specific user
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

// Notify all active managers
export const notifyManagers = async ({
    title,
    message,
    type,
    relatedId = null
}) => {
    const managers = await User.find({
        role: "Manager",
        isActive: true
    }).select("_id");

    if (managers.length === 0) return;

    const notifications = managers.map(manager => ({
        recipient: manager._id,
        title,
        message,
        type,
        relatedId
    }));

    return await Notification.insertMany(notifications);
};

// Notify all active employees
export const notifyEmployees = async ({
    title,
    message,
    type,
    relatedId = null
}) => {
    const employees = await User.find({
        role: "Employee",
        isActive: true
    }).select("_id");

    if (employees.length === 0) return;

    const notifications = employees.map(employee => ({
        recipient: employee._id,
        title,
        message,
        type,
        relatedId
    }));

    return await Notification.insertMany(notifications);
};
