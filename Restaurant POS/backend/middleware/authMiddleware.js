
import jwt from "jsonwebtoken";
import asyncHandler from "express-async-handler";
import User from "../models/User.js";

const protect = asyncHandler(async (req, res, next) => {
    const token =
        req.cookies?.token ||
        (
            req.headers.authorization?.startsWith("Bearer ")
                ? req.headers.authorization.slice(7).trim()
                : null
        );

    if (!token) {
        res.status(401);
        throw new Error("Not authorized. Please login.");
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
        throw new Error("Invalid or expired token. Please login again.");
    }

    if (
        !decoded ||
        typeof decoded !== "object" ||
        !decoded.id
    ) {
        res.status(401);
        throw new Error("Invalid authentication token.");
    }

    const user = await User.findById(decoded.id).select("-password");

    if (!user || !user.isActive) {
        res.status(401);
        throw new Error("Account not found or deactivated.");
    }

    req.user = user;

    next();
});

export default protect;
