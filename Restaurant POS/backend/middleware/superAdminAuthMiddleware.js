
import jwt from "jsonwebtoken";
import asyncHandler from "express-async-handler";
import mongoose from "mongoose";

import SuperAdmin from "../models/SuperAdmin.js";

const protectSuperAdmin = asyncHandler(async (req, res, next) => {
    const token =
        req.cookies?.superAdminToken ||
        (
            req.headers.authorization?.startsWith("Bearer ")
                ? req.headers.authorization.slice(7).trim()
                : null
        );

    if (!token) {
        res.status(401);
        throw new Error("Super Admin authentication required. Please login.");
    }

    if (!process.env.JWT_SECRET) {
        res.status(500);
        throw new Error("Authentication configuration error.");
    }

    let decoded;

    try {
        decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (error) {
        res.status(401);
        throw new Error("Invalid or expired Super Admin token. Please login again.");
    }

    if (
        !decoded ||
        typeof decoded !== "object" ||
        decoded.type !== "SuperAdmin" ||
        !decoded.id ||
        !mongoose.Types.ObjectId.isValid(decoded.id)
    ) {
        res.status(401);
        throw new Error("Invalid Super Admin authentication token.");
    }

    const superAdmin = await SuperAdmin.findById(decoded.id)
        .select("-password");

    if (!superAdmin || !superAdmin.isActive) {
        res.status(401);
        throw new Error("Super Admin account not found or deactivated.");
    }

    req.superAdmin = superAdmin;

    next();
});

export default protectSuperAdmin;
