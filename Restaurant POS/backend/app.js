
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";

import connectDB from "./config/db.js";

// Existing POS Routes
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
import smsRoutes from "./routes/smsRoutes.js";

// Public Registration
import registrationRoutes from "./routes/registrationRoutes.js";

// Restaurant Subscription Payments
import restaurantSubscriptionPaymentRoutes from "./routes/restaurantSubscriptionPaymentRoutes.js";

// Super Admin Routes
import superAdminAdvertisementRoutes from "./routes/superAdminAdvertisementRoutes.js";
import superAdminAuthRoutes from "./routes/superAdminAuthRoutes.js";
import superAdminDashboardRoutes from "./routes/superAdminDashboardRoutes.js";
import superAdminRestaurantRoutes from "./routes/superAdminRestaurantRoutes.js";
import subscriptionRoutes from "./routes/subscriptionRoutes.js";
import superAdminPaymentRoutes from "./routes/superAdminPaymentRoutes.js";
import superAdminNotificationRoutes from "./routes/superAdminNotificationRoutes.js";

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

app.use(async (req, res, next) => {
    try {
        await connectDB();
        next();
    } catch (error) {
        next(error);
    }
});

// Public Registration
app.use("/api/public/register", registrationRoutes);

// Existing POS Authentication
app.use("/api/auth", authRoutes);

// Existing POS Dashboard
app.use("/api/dashboard", dashboardRoutes);

// Existing POS Categories
app.use("/api/categories", categoryRoutes);

// Existing POS Users
app.use("/api/users", userRoutes);

// Existing POS Dishes
app.use("/api/dishes", dishRoutes);

// Existing POS Tables
app.use("/api/tables", tableRoutes);

// Existing POS Orders
app.use("/api/orders", orderRoutes);

// Existing POS Payments
app.use("/api/payments", paymentRoutes);

// Existing POS Waiting List
app.use("/api/waiting-list", waitingListRoutes);

// Existing POS Invoices
app.use("/api/invoices", invoiceRoutes);

app.use("/api/sms", smsRoutes);

// Existing POS Restaurant Settings
app.use("/api/restaurant-settings", restaurantSettingsRoutes);

// Existing POS Notifications
app.use("/api/notifications", notificationRoutes);

// Existing POS Advertisements
app.use("/api/advertisements", advertisementRoutes);

// Existing Public Menu
app.use("/api/public/menu", publicMenuRoutes);

// Existing Public Tables
app.use("/api/public", publicMenuRoutes);

// Existing Public Orders
app.use("/api/public/orders", publicOrderRoutes);

// Existing Public Customer Display
app.use("/api/public", publicDisplayRoutes);

// Restaurant Owner Subscription Payments
app.use(
    "/api/subscription-payments",
    restaurantSubscriptionPaymentRoutes
);

app.use(
    "/api/super-admin/advertisements",
    superAdminAdvertisementRoutes
);

// Super Admin Authentication
app.use("/api/super-admin/auth", superAdminAuthRoutes);

// Super Admin Dashboard
app.use("/api/super-admin/dashboard", superAdminDashboardRoutes);

// Super Admin Restaurant Management
app.use("/api/super-admin/restaurants", superAdminRestaurantRoutes);

// Super Admin Subscriptions and Plans
app.use("/api/super-admin/subscriptions", subscriptionRoutes);

// Super Admin Subscription Payments
app.use("/api/super-admin/payments", superAdminPaymentRoutes);

// Super Admin Notifications
app.use("/api/super-admin/notifications", superAdminNotificationRoutes);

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
