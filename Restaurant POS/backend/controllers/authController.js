
import asyncHandler from "express-async-handler";
import User from "../models/User.js";
import generateToken from "../utils/generateToken.js";

// @desc Login Manager, Employee or Kitchen
// @route POST /api/auth/login
export const loginUser = asyncHandler(async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        res.status(400);
        throw new Error("Please enter email and password");
    }

    const user = await User.findOne({
        email: email.trim().toLowerCase()
    }).select("+password");

    if (!user || !(await user.comparePassword(password))) {
        res.status(401);
        throw new Error("Invalid email or password");
    }

    if (!user.isActive) {
        res.status(403);
        throw new Error("Your account has been deactivated");
    }

    const allowedRoles = ["Manager", "Employee", "Kitchen"];

    if (!allowedRoles.includes(user.role)) {
        res.status(403);
        throw new Error("Your account role is not authorized");
    }

    generateToken(res, user._id);

    res.status(200).json({
        success: true,
        message: "Login successful",
        user: {
            id: user._id,
            name: user.name,
            email: user.email,
            phone: user.phone,
            role: user.role,
            restaurant: user.restaurant || null
        }
    });
});

// @desc Logout user
// @route POST /api/auth/logout
export const logoutUser = asyncHandler(async (req, res) => {
    res.cookie("token", "", {
        httpOnly: true,
        expires: new Date(0),
        secure: process.env.NODE_ENV === "production",
        sameSite: process.env.NODE_ENV === "production" ? "none" : "lax"
    });

    res.status(200).json({
        success: true,
        message: "Logout successful"
    });
});

// @desc Get logged-in user profile
// @route GET /api/auth/me
export const getMe = asyncHandler(async (req, res) => {
    res.status(200).json({
        success: true,
        user: {
            id: req.user._id,
            name: req.user.name,
            email: req.user.email,
            phone: req.user.phone,
            role: req.user.role,
            restaurant: req.user.restaurant || null
        }
    });
});

// @desc Change password
// @route PUT /api/auth/change-password
export const changePassword = asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
        res.status(400);
        throw new Error("Please enter current and new password");
    }

    if (newPassword.length < 8) {
        res.status(400);
        throw new Error("New password must contain at least 8 characters");
    }

    const user = await User.findById(req.user._id).select("+password");

    if (!user) {
        res.status(404);
        throw new Error("User not found");
    }

    const isMatch = await user.comparePassword(currentPassword);

    if (!isMatch) {
        res.status(400);
        throw new Error("Current password is incorrect");
    }

    user.password = newPassword;
    await user.save();

    generateToken(res, user._id);

    res.status(200).json({
        success: true,
        message: "Password changed successfully"
    });
});
