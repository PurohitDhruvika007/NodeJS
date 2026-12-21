
import asyncHandler from "express-async-handler";
import jwt from "jsonwebtoken";

import SuperAdmin from "../models/SuperAdmin.js";

const generateSuperAdminToken = (res, superAdminId) => {
    if (!process.env.JWT_SECRET) {
        throw new Error("JWT_SECRET is not configured.");
    }

    const expiresIn = process.env.JWT_EXPIRE || "7d";

    const token = jwt.sign(
        {
            id: superAdminId,
            type: "SuperAdmin"
        },
        process.env.JWT_SECRET,
        {
            expiresIn
        }
    );

    res.cookie("superAdminToken", token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite:
            process.env.NODE_ENV === "production"
                ? "none"
                : "lax",
        maxAge: 7 * 24 * 60 * 60 * 1000
    });

    return token;
};

// @desc Super Admin Login
// @route POST /api/super-admin/auth/login
// @access Public
export const loginSuperAdmin = asyncHandler(async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        res.status(400);
        throw new Error("Please enter email and password.");
    }

    const superAdmin = await SuperAdmin.findOne({
        email: email.toLowerCase().trim()
    }).select("+password");

    if (
        !superAdmin ||
        !(await superAdmin.comparePassword(password))
    ) {
        res.status(401);
        throw new Error("Invalid email or password.");
    }

    if (!superAdmin.isActive) {
        res.status(403);
        throw new Error("Your Super Admin account has been deactivated.");
    }

    superAdmin.lastLogin = new Date();

    await superAdmin.save();

    generateSuperAdminToken(res, superAdmin._id);

    res.status(200).json({
        success: true,
        message: "Super Admin login successful.",
        superAdmin: {
            id: superAdmin._id,
            name: superAdmin.name,
            email: superAdmin.email,
            isActive: superAdmin.isActive,
            lastLogin: superAdmin.lastLogin
        }
    });
});

// @desc Super Admin Logout
// @route POST /api/super-admin/auth/logout
// @access Public
export const logoutSuperAdmin = asyncHandler(async (req, res) => {
    res.cookie("superAdminToken", "", {
        httpOnly: true,
        expires: new Date(0),
        secure: process.env.NODE_ENV === "production",
        sameSite:
            process.env.NODE_ENV === "production"
                ? "none"
                : "lax"
    });

    res.status(200).json({
        success: true,
        message: "Super Admin logout successful."
    });
});

// @desc Get logged-in Super Admin profile
// @route GET /api/super-admin/auth/me
// @access Super Admin
export const getSuperAdminMe = asyncHandler(async (req, res) => {
    res.status(200).json({
        success: true,
        superAdmin: {
            id: req.superAdmin._id,
            name: req.superAdmin.name,
            email: req.superAdmin.email,
            isActive: req.superAdmin.isActive,
            lastLogin: req.superAdmin.lastLogin,
            createdAt: req.superAdmin.createdAt
        }
    });
});

// @desc Change Super Admin password
// @route PUT /api/super-admin/auth/change-password
// @access Super Admin
export const changeSuperAdminPassword = asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
        res.status(400);
        throw new Error("Please enter current and new password.");
    }

    if (newPassword.length < 8) {
        res.status(400);
        throw new Error("New password must contain at least 8 characters.");
    }

    if (currentPassword === newPassword) {
        res.status(400);
        throw new Error("New password must be different from current password.");
    }

    const superAdmin = await SuperAdmin.findById(
        req.superAdmin._id
    ).select("+password");

    if (!superAdmin || !superAdmin.isActive) {
        res.status(404);
        throw new Error("Super Admin account not found.");
    }

    const isMatch = await superAdmin.comparePassword(currentPassword);

    if (!isMatch) {
        res.status(400);
        throw new Error("Current password is incorrect.");
    }

    superAdmin.password = newPassword;

    await superAdmin.save();

    generateSuperAdminToken(res, superAdmin._id);

    res.status(200).json({
        success: true,
        message: "Super Admin password changed successfully."
    });
});
