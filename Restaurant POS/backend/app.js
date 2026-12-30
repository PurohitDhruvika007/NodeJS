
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

// Customer Database
import customerRoutes from "./routes/customerRoutes.js";

// Inventory, Supplier, Purchase and Recipe Management
import inventoryRoutes from "./routes/inventoryRoutes.js";
import supplierRoutes from "./routes/supplierRoutes.js";
import purchaseRoutes from "./routes/purchaseRoutes.js";
import recipeRoutes from "./routes/recipeRoutes.js";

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

// --------------------------------------------------
// CORS CONFIGURATION
// --------------------------------------------------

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

// --------------------------------------------------
// GLOBAL MIDDLEWARE
// --------------------------------------------------

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// --------------------------------------------------
// DATABASE CONNECTION
// --------------------------------------------------

app.use(async (req, res, next) => {
    try {
        await connectDB();
        next();
    } catch (error) {
        next(error);
    }
});

// --------------------------------------------------
// PUBLIC REGISTRATION
// --------------------------------------------------

app.use("/api/public/register", registrationRoutes);

// --------------------------------------------------
// POS AUTHENTICATION
// --------------------------------------------------

app.use("/api/auth", authRoutes);

// --------------------------------------------------
// POS DASHBOARD
// --------------------------------------------------

app.use("/api/dashboard", dashboardRoutes);

// --------------------------------------------------
// POS CATEGORIES
// --------------------------------------------------

app.use("/api/categories", categoryRoutes);

// --------------------------------------------------
// POS USERS
// --------------------------------------------------

app.use("/api/users", userRoutes);

// --------------------------------------------------
// POS DISHES
// --------------------------------------------------

app.use("/api/dishes", dishRoutes);

// --------------------------------------------------
// POS TABLES
// --------------------------------------------------

app.use("/api/tables", tableRoutes);

// --------------------------------------------------
// POS ORDERS
// --------------------------------------------------

app.use("/api/orders", orderRoutes);

// --------------------------------------------------
// POS PAYMENTS
// --------------------------------------------------

app.use("/api/payments", paymentRoutes);

// --------------------------------------------------
// POS WAITING LIST
// --------------------------------------------------

app.use("/api/waiting-list", waitingListRoutes);

// --------------------------------------------------
// POS INVOICES
// --------------------------------------------------

app.use("/api/invoices", invoiceRoutes);

// --------------------------------------------------
// CUSTOMER DATABASE
// --------------------------------------------------

app.use("/api/customers", customerRoutes);

// --------------------------------------------------
// INVENTORY MANAGEMENT
// --------------------------------------------------

app.use("/api/inventory", inventoryRoutes);

// --------------------------------------------------
// SUPPLIER MANAGEMENT
// --------------------------------------------------

app.use("/api/suppliers", supplierRoutes);

// --------------------------------------------------
// PURCHASE MANAGEMENT
// --------------------------------------------------

app.use("/api/purchases", purchaseRoutes);

// --------------------------------------------------
// RECIPE MANAGEMENT
// --------------------------------------------------

app.use("/api/recipes", recipeRoutes);

// --------------------------------------------------
// SMS ROUTES
// --------------------------------------------------

app.use("/api/sms", smsRoutes);

// --------------------------------------------------
// RESTAURANT SETTINGS
// --------------------------------------------------

app.use(
    "/api/restaurant-settings",
    restaurantSettingsRoutes
);

// --------------------------------------------------
// POS NOTIFICATIONS
// --------------------------------------------------

app.use("/api/notifications", notificationRoutes);

// --------------------------------------------------
// POS ADVERTISEMENTS
// --------------------------------------------------

app.use("/api/advertisements", advertisementRoutes);

// --------------------------------------------------
// PUBLIC MENU
// --------------------------------------------------

app.use("/api/public/menu", publicMenuRoutes);

// Existing Public Tables
app.use("/api/public", publicMenuRoutes);

// --------------------------------------------------
// PUBLIC ORDERS
// --------------------------------------------------

app.use("/api/public/orders", publicOrderRoutes);

// --------------------------------------------------
// PUBLIC CUSTOMER DISPLAY
// --------------------------------------------------

app.use("/api/public", publicDisplayRoutes);

// --------------------------------------------------
// RESTAURANT SUBSCRIPTION PAYMENTS
// --------------------------------------------------

app.use(
    "/api/subscription-payments",
    restaurantSubscriptionPaymentRoutes
);

// --------------------------------------------------
// SUPER ADMIN ADVERTISEMENTS
// --------------------------------------------------

app.use(
    "/api/super-admin/advertisements",
    superAdminAdvertisementRoutes
);

// --------------------------------------------------
// SUPER ADMIN AUTHENTICATION
// --------------------------------------------------

app.use(
    "/api/super-admin/auth",
    superAdminAuthRoutes
);

// --------------------------------------------------
// SUPER ADMIN DASHBOARD
// --------------------------------------------------

app.use(
    "/api/super-admin/dashboard",
    superAdminDashboardRoutes
);

// --------------------------------------------------
// SUPER ADMIN RESTAURANTS
// --------------------------------------------------

app.use(
    "/api/super-admin/restaurants",
    superAdminRestaurantRoutes
);

// --------------------------------------------------
// SUPER ADMIN SUBSCRIPTIONS
// --------------------------------------------------

app.use(
    "/api/super-admin/subscriptions",
    subscriptionRoutes
);

// --------------------------------------------------
// SUPER ADMIN PAYMENTS
// --------------------------------------------------

app.use(
    "/api/super-admin/payments",
    superAdminPaymentRoutes
);

// --------------------------------------------------
// SUPER ADMIN NOTIFICATIONS
// --------------------------------------------------

app.use(
    "/api/super-admin/notifications",
    superAdminNotificationRoutes
);

// --------------------------------------------------
// API HEALTH CHECK
// --------------------------------------------------

app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Restaurant POS API is running"
    });
});

// --------------------------------------------------
// ERROR HANDLING
// --------------------------------------------------

app.use(notFound);
app.use(errorHandler);

export default app;
