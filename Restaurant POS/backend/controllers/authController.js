
import asyncHandler from "express-async-handler";

import User from "../models/User.js";
import Restaurant from "../models/Restaurant.js";
import generateToken from "../utils/generateToken.js";

// LOGIN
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

    if (!user.restaurant) {
        res.status(403);
        throw new Error("Your account is not linked to a restaurant");
    }

    const restaurant = await Restaurant.findById(user.restaurant)
        .select("_id status isActive");

    if (!restaurant) {
        res.status(403);
        throw new Error("Your restaurant account was not found");
    }

    if (!restaurant.isActive) {
        res.status(403);
        throw new Error("Your restaurant account is inactive");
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
            restaurant: user.restaurant
        }
    });
});

// LOGOUT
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

// GET LOGGED-IN USER
export const getMe = asyncHandler(async (req, res) => {
    if (!req.user) {
        return res.status(200).json({
            success: true,
            user: null
        });
    }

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

// CHANGE PASSWORD
export const changePassword = asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
        res.status(400);
        throw new Error("Please enter current and new password");
    }

    if (
        typeof newPassword !== "string" ||
        newPassword.length < 8
    ) {
        res.status(400);
        throw new Error("New password must contain at least 8 characters");
    }

    const user = await User.findById(req.user._id)
        .select("+password");

    if (!user) {
        res.status(404);
        throw new Error("User not found");
    }

    if (!user.restaurant) {
        res.status(403);
        throw new Error("Your account is not linked to a restaurant");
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
