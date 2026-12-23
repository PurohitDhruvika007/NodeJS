
import asyncHandler from "express-async-handler";
import mongoose from "mongoose";

import User from "../models/User.js";
import Order from "../models/Order.js";
import Payment from "../models/Payment.js";
import Invoice from "../models/Invoice.js";
import Notification from "../models/Notification.js";
import WaitingList from "../models/WaitingList.js";

const VALID_ROLES = ["Manager", "Employee", "Kitchen"];

// --------------------------------------------------
// HELPERS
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

const validateUserId = (id) => {
    if (!mongoose.Types.ObjectId.isValid(id)) {
        const error = new Error("Invalid user ID");
        error.statusCode = 400;
        throw error;
    }
};

const ensureAnotherActiveManager = async (userId, restaurantId) => {
    const anotherManager = await User.findOne({
        restaurant: restaurantId,
        role: "Manager",
        isActive: true,
        _id: { $ne: userId }
    });

    if (!anotherManager) {
        const error = new Error(
            "At least one active Manager must remain in the restaurant"
        );
        error.statusCode = 400;
        throw error;
    }
};

const escapeRegex = (value) => {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

// --------------------------------------------------
// CREATE USER
// --------------------------------------------------

export const createUser = asyncHandler(async (req, res) => {
    const restaurantId = getRestaurantId(req);

    const { name, email, password, phone, role } = req.body;

    if (!name || !email || !password || !phone || !role) {
        res.status(400);
        throw new Error("All fields are required");
    }

    if (!VALID_ROLES.includes(role)) {
        res.status(400);
        throw new Error("Invalid user role");
    }

    if (typeof password !== "string" || password.length < 8) {
        res.status(400);
        throw new Error("Password must contain at least 8 characters");
    }

    if (!/^[0-9]{10}$/.test(String(phone).trim())) {
        res.status(400);
        throw new Error("Phone number must contain exactly 10 digits");
    }

    const normalizedEmail = email.toLowerCase().trim();

    // Email remains globally unique for email-based login.
    const existingUser = await User.findOne({
        email: normalizedEmail
    });

    if (existingUser) {
        res.status(409);
        throw new Error("Email already exists");
    }

    const user = await User.create({
        restaurant: restaurantId,
        name: name.trim(),
        email: normalizedEmail,
        password,
        phone: String(phone).trim(),
        role,
        createdBy: req.user._id
    });

    res.status(201).json({
        success: true,
        message: `${role} created successfully`,
        user: {
            _id: user._id,
            id: user._id,
            name: user.name,
            email: user.email,
            phone: user.phone,
            role: user.role,
            isActive: user.isActive
        }
    });
});

// --------------------------------------------------
// GET ALL USERS
// --------------------------------------------------

export const getAllUsers = asyncHandler(async (req, res) => {
    const restaurantId = getRestaurantId(req);

    const { role, search } = req.query;

    const page = Math.max(
        1,
        parseInt(req.query.page, 10) || 1
    );

    const limit = Math.min(
        100,
        Math.max(1, parseInt(req.query.limit, 10) || 20)
    );

    const skip = (page - 1) * limit;

    const filter = {
        restaurant: restaurantId
    };

    if (role) {
        if (!VALID_ROLES.includes(role)) {
            res.status(400);
            throw new Error("Invalid user role filter");
        }

        filter.role = role;
    }

    if (search) {
        const safeSearch = escapeRegex(String(search).trim());

        filter.$or = [
            { name: { $regex: safeSearch, $options: "i" } },
            { email: { $regex: safeSearch, $options: "i" } },
            { phone: { $regex: safeSearch, $options: "i" } }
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

// --------------------------------------------------
// GET SINGLE USER
// --------------------------------------------------

export const getUserById = asyncHandler(async (req, res) => {
    const restaurantId = getRestaurantId(req);

    validateUserId(req.params.id);

    const user = await User.findOne({
        _id: req.params.id,
        restaurant: restaurantId
    }).select("-password");

    if (!user) {
        res.status(404);
        throw new Error("User not found");
    }

    res.status(200).json({
        success: true,
        user
    });
});

// --------------------------------------------------
// UPDATE USER
// --------------------------------------------------

export const updateUser = asyncHandler(async (req, res) => {
    const restaurantId = getRestaurantId(req);

    validateUserId(req.params.id);

    const { name, email, phone, role, isActive } = req.body;

    const user = await User.findOne({
        _id: req.params.id,
        restaurant: restaurantId
    });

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
        if (!/^[0-9]{10}$/.test(String(phone).trim())) {
            res.status(400);
            throw new Error("Phone number must contain exactly 10 digits");
        }

        user.phone = String(phone).trim();
    }

    if (role !== undefined) {
        if (!VALID_ROLES.includes(role)) {
            res.status(400);
            throw new Error("Invalid user role");
        }

        if (
            user.role === "Manager" &&
            user.isActive &&
            role !== "Manager"
        ) {
            await ensureAnotherActiveManager(
                user._id,
                restaurantId
            );
        }

        user.role = role;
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

        if (
            user.role === "Manager" &&
            user.isActive &&
            !isActive
        ) {
            await ensureAnotherActiveManager(
                user._id,
                restaurantId
            );
        }

        user.isActive = isActive;
    }

    await user.save();

    const updatedUser = await User.findOne({
        _id: user._id,
        restaurant: restaurantId
    }).select("-password");

    res.status(200).json({
        success: true,
        message: "User updated successfully",
        user: updatedUser
    });
});

// --------------------------------------------------
// ACTIVATE / DEACTIVATE USER
// --------------------------------------------------

export const updateUserStatus = asyncHandler(async (req, res) => {
    const restaurantId = getRestaurantId(req);

    validateUserId(req.params.id);

    const { isActive } = req.body;

    if (typeof isActive !== "boolean") {
        res.status(400);
        throw new Error("Please provide a valid account status");
    }

    const user = await User.findOne({
        _id: req.params.id,
        restaurant: restaurantId
    });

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

    if (
        user.role === "Manager" &&
        user.isActive &&
        !isActive
    ) {
        await ensureAnotherActiveManager(
            user._id,
            restaurantId
        );
    }

    user.isActive = isActive;

    await user.save();

    res.status(200).json({
        success: true,
        message: `User ${isActive ? "activated" : "deactivated"} successfully`,
        user: {
            _id: user._id,
            role: user.role,
            isActive: user.isActive
        }
    });
});

// --------------------------------------------------
// CHECK HISTORICAL REFERENCES
// --------------------------------------------------

const hasHistoricalRecords = async (userId, restaurantId) => {
    const [
        orders,
        payments,
        invoices,
        notifications,
        waitingListEntries,
        createdUsers
    ] = await Promise.all([
        Order.exists({
            restaurant: restaurantId,
            employee: userId
        }),

        Payment.exists({
            restaurant: restaurantId,
            receivedBy: userId
        }),

        Invoice.exists({
            restaurant: restaurantId,
            generatedBy: userId
        }),

        Notification.exists({
            restaurant: restaurantId,
            recipient: userId
        }),

        WaitingList.exists({
            restaurant: restaurantId,
            addedBy: userId
        }),

        User.exists({
            restaurant: restaurantId,
            createdBy: userId
        })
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

// --------------------------------------------------
// DELETE USER
// --------------------------------------------------

export const deleteUser = asyncHandler(async (req, res) => {
    const restaurantId = getRestaurantId(req);

    validateUserId(req.params.id);

    const user = await User.findOne({
        _id: req.params.id,
        restaurant: restaurantId
    });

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
        await ensureAnotherActiveManager(
            user._id,
            restaurantId
        );
    }

    const hasRecords = await hasHistoricalRecords(
        user._id,
        restaurantId
    );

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
