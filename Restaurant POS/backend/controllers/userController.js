
import asyncHandler from "express-async-handler";
import mongoose from "mongoose";

import User from "../models/User.js";
import Order from "../models/Order.js";
import Payment from "../models/Payment.js";
import Invoice from "../models/Invoice.js";
import Notification from "../models/Notification.js";
import WaitingList from "../models/WaitingList.js";

const validateUserId = (id) => {
    if (!mongoose.Types.ObjectId.isValid(id)) {
        const error = new Error("Invalid user ID");
        error.statusCode = 400;
        throw error;
    }
};

const ensureAnotherActiveManager = async (userId) => {
    const anotherManager = await User.findOne({
        role: "Manager",
        isActive: true,
        _id: { $ne: userId }
    });

    if (!anotherManager) {
        const error = new Error(
            "At least one active Manager must remain in the system"
        );
        error.statusCode = 400;
        throw error;
    }
};

const escapeRegex = (value) => {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

// Create Manager or Employee
export const createUser = asyncHandler(async (req, res) => {
    const { name, email, password, phone, role, isActive } = req.body;

    if (!name || !email || !password || !role) {
        res.status(400);
        throw new Error("Name, email, password and role are required");
    }

    const normalizedRole = String(role).toLowerCase();

    if (!["manager", "employee"].includes(normalizedRole)) {
        res.status(400);
        throw new Error("Invalid user role");
    }

    if (typeof password !== "string" || password.length < 8) {
        res.status(400);
        throw new Error("Password must contain at least 8 characters");
    }

    const normalizedEmail = email.toLowerCase().trim();

    const normalizedPhone = phone?.trim() || "";

    if (normalizedPhone && !/^\d{10}$/.test(normalizedPhone)) {
        res.status(400);
        throw new Error("Phone number must contain exactly 10 digits");
    }

    const existingUser = await User.findOne({
        email: normalizedEmail
    });

    if (existingUser) {
        res.status(409);
        throw new Error("Email already exists");
    }

    const user = await User.create({
        name: name.trim(),
        email: normalizedEmail,
        password,
        ...(normalizedPhone ? { phone: normalizedPhone } : {}),
        role: normalizedRole === "manager" ? "Manager" : "Employee",
        isActive: typeof isActive === "boolean" ? isActive : true,
        createdBy: req.user._id
    });

    res.status(201).json({
        success: true,
        message: `${user.role} created successfully`,
        user: {
            id: user._id,
            name: user.name,
            email: user.email,
            phone: user.phone,
            role: user.role,
            isActive: user.isActive
        }
    });
});

// Get all users with pagination and search
export const getAllUsers = asyncHandler(async (req, res) => {
    const { role, search } = req.query;

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(
        100,
        Math.max(1, parseInt(req.query.limit, 10) || 20)
    );

    const skip = (page - 1) * limit;

    const filter = {};

    if (role) {
        const normalizedRole = String(role).toLowerCase();

        if (!["manager", "employee"].includes(normalizedRole)) {
            res.status(400);
            throw new Error("Invalid user role filter");
        }

        filter.role =
            normalizedRole === "manager" ? "Manager" : "Employee";
    }

    if (search) {
        const safeSearch = escapeRegex(String(search).trim());

        filter.$or = [
            { name: { $regex: safeSearch, $options: "i" } },
            { email: { $regex: safeSearch, $options: "i" } }
        ];
    }

    const [users, totalUsers] = await Promise.all([
        User.find(filter)
            .select("-password")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit),

        User.countDocuments(filter)
    ]);

    res.status(200).json({
        success: true,
        count: users.length,
        totalUsers,
        currentPage: page,
        totalPages: Math.ceil(totalUsers / limit),
        users
    });
});

// Get single user
export const getUserById = asyncHandler(async (req, res) => {
    validateUserId(req.params.id);

    const user = await User.findById(req.params.id)
        .select("-password");

    if (!user) {
        res.status(404);
        throw new Error("User not found");
    }

    res.status(200).json({
        success: true,
        user
    });
});


export const updateUser = asyncHandler(async (req, res) => {
    validateUserId(req.params.id);

    const { name, email, phone, role, isActive } = req.body;

    const user = await User.findById(req.params.id);

    if (!user) {
        res.status(404);
        throw new Error("User not found");
    }

    if (user.isDefaultManager) {
        res.status(403);
        throw new Error("Default manager account cannot be modified");
    }

    if (email !== undefined) {
        const normalizedEmail = email.toLowerCase().trim();

        const existingUser = await User.findOne({
            email: normalizedEmail,
            _id: { $ne: user._id }
        });

        if (existingUser) {
            res.status(409);
            throw new Error("Email already exists");
        }

        user.email = normalizedEmail;
    }

    if (name !== undefined) {
        user.name = name.trim();
    }

    if (phone !== undefined) {
        const normalizedPhone = phone.trim();

        if (normalizedPhone && !/^\d{10}$/.test(normalizedPhone)) {
            res.status(400);
            throw new Error("Phone number must contain exactly 10 digits");
        }

        user.phone = normalizedPhone;
    }

    if (role !== undefined) {
        const normalizedRole = String(role).toLowerCase();

        if (!["manager", "employee"].includes(normalizedRole)) {
            res.status(400);
            throw new Error("Invalid user role");
        }

        const newRole =
            normalizedRole === "manager" ? "Manager" : "Employee";

        if (
            user.role === "Manager" &&
            user.isActive &&
            newRole === "Employee"
        ) {
            await ensureAnotherActiveManager(user._id);
        }

        user.role = newRole;
    }

    if (isActive !== undefined) {
        if (typeof isActive !== "boolean") {
            res.status(400);
            throw new Error("Please provide a valid account status");
        }

        if (user._id.equals(req.user._id) && !isActive) {
            res.status(400);
            throw new Error("You cannot deactivate your own account");
        }

        if (user.isDefaultManager && !isActive) {
            res.status(403);
            throw new Error("Default manager cannot be deactivated");
        }

        if (user.role === "Manager" && user.isActive && !isActive) {
            await ensureAnotherActiveManager(user._id);
        }

        user.isActive = isActive;
    }

    await user.save();

    const updatedUser = await User.findById(user._id)
        .select("-password");

    res.status(200).json({
        success: true,
        message: "User updated successfully",
        user: updatedUser
    });
});


// Activate or deactivate user
export const updateUserStatus = asyncHandler(async (req, res) => {
    validateUserId(req.params.id);

    const { isActive } = req.body;

    if (typeof isActive !== "boolean") {
        res.status(400);
        throw new Error("Please provide a valid account status");
    }

    const user = await User.findById(req.params.id);

    if (!user) {
        res.status(404);
        throw new Error("User not found");
    }

    if (user.isDefaultManager && !isActive) {
        res.status(403);
        throw new Error("Default manager cannot be deactivated");
    }

    if (user._id.equals(req.user._id) && !isActive) {
        res.status(400);
        throw new Error("You cannot deactivate your own account");
    }

    if (user.role === "Manager" && user.isActive && !isActive) {
        await ensureAnotherActiveManager(user._id);
    }

    user.isActive = isActive;

    await user.save();

    res.status(200).json({
        success: true,
        message: `User ${isActive ? "activated" : "deactivated"} successfully`
    });
});

// Check historical references before deletion
const hasHistoricalRecords = async (userId) => {
    const [
        orders,
        payments,
        invoices,
        notifications,
        waitingListEntries,
        createdUsers
    ] = await Promise.all([
        Order.exists({ employee: userId }),
        Payment.exists({ receivedBy: userId }),
        Invoice.exists({ generatedBy: userId }),
        Notification.exists({ recipient: userId }),
        WaitingList.exists({ addedBy: userId }),
        User.exists({ createdBy: userId })
    ]);

    return Boolean(
        orders ||
        payments ||
        invoices ||
        notifications ||
        waitingListEntries ||
        createdUsers
    );
};

// Delete user only when no historical references exist
export const deleteUser = asyncHandler(async (req, res) => {
    validateUserId(req.params.id);

    const user = await User.findById(req.params.id);

    if (!user) {
        res.status(404);
        throw new Error("User not found");
    }

    if (user.isDefaultManager) {
        res.status(403);
        throw new Error("Default manager cannot be deleted");
    }

    if (user._id.equals(req.user._id)) {
        res.status(400);
        throw new Error("You cannot delete your own account");
    }

    if (user.role === "Manager" && user.isActive) {
        await ensureAnotherActiveManager(user._id);
    }

    const hasRecords = await hasHistoricalRecords(user._id);

    if (hasRecords) {
        res.status(409);
        throw new Error(
            "This user has historical records and cannot be permanently deleted. Deactivate the account instead."
        );
    }

    await user.deleteOne();

    res.status(200).json({
        success: true,
        message: "User deleted successfully"
    });
});
