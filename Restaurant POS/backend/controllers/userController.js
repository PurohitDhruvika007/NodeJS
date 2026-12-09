
import asyncHandler from "express-async-handler";
import User from "../models/User.js";

// Check whether another active manager exists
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

// Create Manager or Employee
export const createUser = asyncHandler(async (req, res) => {
    const { name, email, password, phone, role } = req.body;

    if (!name || !email || !password || !phone || !role) {
        res.status(400);
        throw new Error("All fields are required");
    }

    if (!["Manager", "Employee"].includes(role)) {
        res.status(400);
        throw new Error("Invalid user role");
    }

    if (typeof password !== "string" || password.length < 8) {
        res.status(400);
        throw new Error("Password must contain at least 8 characters");
    }

    const normalizedEmail = email.toLowerCase().trim();

    const existingUser = await User.findOne({
        email: normalizedEmail
    });

    if (existingUser) {
        res.status(409);
        throw new Error("Email already exists");
    }

    const user = await User.create({
        name,
        email: normalizedEmail,
        password,
        phone,
        role,
        createdBy: req.user._id
    });

    res.status(201).json({
        success: true,
        message: `${role} created successfully`,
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

// Get all users
export const getAllUsers = asyncHandler(async (req, res) => {
    const { role, search } = req.query;

    const filter = {};

    if (role) {
        if (!["Manager", "Employee"].includes(role)) {
            res.status(400);
            throw new Error("Invalid user role filter");
        }

        filter.role = role;
    }

    if (search) {
        filter.$or = [
            { name: { $regex: search, $options: "i" } },
            { email: { $regex: search, $options: "i" } }
        ];
    }

    const users = await User.find(filter)
        .select("-password")
        .sort({ createdAt: -1 });

    res.status(200).json({
        success: true,
        count: users.length,
        users
    });
});

// Get single user
export const getUserById = asyncHandler(async (req, res) => {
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

// Update user
export const updateUser = asyncHandler(async (req, res) => {
    const { name, email, phone, role } = req.body;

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

    if (name !== undefined) user.name = name;
    if (phone !== undefined) user.phone = phone;

    if (role !== undefined) {
        if (!["Manager", "Employee"].includes(role)) {
            res.status(400);
            throw new Error("Invalid user role");
        }

        if (
            user.role === "Manager" &&
            user.isActive &&
            role === "Employee"
        ) {
            await ensureAnotherActiveManager(user._id);
        }

        user.role = role;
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

    if (
        user.role === "Manager" &&
        user.isActive &&
        !isActive
    ) {
        await ensureAnotherActiveManager(user._id);
    }

    user.isActive = isActive;
    await user.save();

    res.status(200).json({
        success: true,
        message: `User ${isActive ? "activated" : "deactivated"} successfully`
    });
});

// Delete user
export const deleteUser = asyncHandler(async (req, res) => {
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

    await user.deleteOne();

    res.status(200).json({
        success: true,
        message: "User deleted successfully"
    });
});
