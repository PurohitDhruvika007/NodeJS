
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import authRoutes from "./routes/authRoutes.js";
import { notFound, errorHandler } from "./middleware/errorMiddleware.js";
import userRoutes from "./routes/userRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";
import categoryRoutes from "./routes/categoryRoutes.js";
import dishRoutes from "./routes/dishRoutes.js"
import tableRoutes from "./routes/tableRoutes.js"
import diningSessionRoutes from "./routes/diningSessionRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import reportRoutes from "./routes/reportRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import waitingListRoutes from "./routes/waitingListRoutes.js";
import invoiceRoutes from "./routes/invoiceRoutes.js";
import restaurantSettingsRoutes from "./routes/restaurantSettingsRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";

const app = express();

app.use(cors({
    origin: process.env.CLIENT_URL,
    credentials: true
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use("/api/auth", authRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/users", userRoutes);
app.use("/api/dishes", dishRoutes);
app.use("/api/tables", tableRoutes);
app.use("/api/sessions", diningSessionRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/waiting-list", waitingListRoutes);
app.use("/api/invoices", invoiceRoutes);
app.use("/api/restaurant-settings", restaurantSettingsRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/reports", reportRoutes);


app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Restaurant POS API is running"
    });
});

app.use(notFound);
app.use(errorHandler);

export default app;
