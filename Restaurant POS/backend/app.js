
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";

import connectDB from "./config/db.js";

import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";
import categoryRoutes from "./routes/categoryRoutes.js";
import dishRoutes from "./routes/dishRoutes.js";
import tableRoutes from "./routes/tableRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import waitingListRoutes from "./routes/waitingListRoutes.js";
import invoiceRoutes from "./routes/invoiceRoutes.js";
import restaurantSettingsRoutes from "./routes/restaurantSettingsRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import advertisementRoutes from "./routes/advertisementRoutes.js";
import publicMenuRoutes from "./routes/publicMenuRoutes.js";
import publicOrderRoutes from "./routes/publicOrderRoutes.js";
import publicDisplayRoutes from "./routes/publicDisplayRoutes.js";

import {
    notFound,
    errorHandler
} from "./middleware/errorMiddleware.js";

const app = express();

const allowedOrigins = (
    process.env.CLIENT_URL || "http://localhost:5173"
)
    .split(",")
    .map((origin) => origin.trim());

app.use(cors({
    origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
            return callback(null, true);
        }

        return callback(new Error("Not allowed by CORS"));
    },
    credentials: true
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Connect to MongoDB before processing requests
app.use(async (req, res, next) => {
    try {
        await connectDB();
        next();
    } catch (error) {
        next(error);
    }
});

// Authentication
app.use("/api/auth", authRoutes);

// Dashboard
app.use("/api/dashboard", dashboardRoutes);

// Categories
app.use("/api/categories", categoryRoutes);

// Users
app.use("/api/users", userRoutes);

// Dishes
app.use("/api/dishes", dishRoutes);

// Tables
app.use("/api/tables", tableRoutes);

// Orders
app.use("/api/orders", orderRoutes);

// Payments
app.use("/api/payments", paymentRoutes);

// Waiting List
app.use("/api/waiting-list", waitingListRoutes);

// Invoices
app.use("/api/invoices", invoiceRoutes);

// Restaurant Settings
app.use("/api/restaurant-settings", restaurantSettingsRoutes);

// Notifications
app.use("/api/notifications", notificationRoutes);

// Advertisements
app.use("/api/advertisements", advertisementRoutes);

// Public Menu
app.use("/api/public/menu", publicMenuRoutes);

// Public Tables
app.use("/api/public", publicMenuRoutes);

// Public Orders
app.use("/api/public/orders", publicOrderRoutes);

// Public Customer Display
app.use("/api/public", publicDisplayRoutes);

// API Health Check
app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Restaurant POS API is running"
    });
});

// Error Handling
app.use(notFound);
app.use(errorHandler);

export default app;
