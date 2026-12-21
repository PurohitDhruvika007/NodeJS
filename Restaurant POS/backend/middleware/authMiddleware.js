
import jwt from "jsonwebtoken";
import asyncHandler from "express-async-handler";
import User from "../models/User.js";

const getToken = (req) => {
    return (
        req.cookies?.token ||
        (
            req.headers.authorization?.startsWith("Bearer ")
                ? req.headers.authorization.slice(7).trim()
                : null
        )
    );
};

const protect = asyncHandler(async (req, res, next) => {
    const token = getToken(req);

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
    } catch {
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

// Optional authentication.
// Public routes remain accessible without login.
// If a valid Manager token exists, req.user is populated.
export const optionalProtect = asyncHandler(async (req, res, next) => {
    const token = getToken(req);

    if (!token || !process.env.JWT_SECRET) {
        return next();
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        if (
            decoded &&
            typeof decoded === "object" &&
            decoded.id
        ) {
            const user = await User.findById(decoded.id)
                .select("-password");

            if (user && user.isActive) {
                req.user = user;
            }
        }
    } catch {
        // Invalid optional tokens do not block public menu access.
    }

    next();
});

export default protect;
