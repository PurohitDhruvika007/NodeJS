
import asyncHandler from "express-async-handler";
import mongoose from "mongoose";

import Order from "../models/Order.js";
import User from "../models/User.js";
import Dish from "../models/Dish.js";
import Table from "../models/Table.js";
import Payment from "../models/Payment.js";

const ORDER_STATUSES = [
    "Pending",
    "Preparing",
    "Ready",
    "Completed",
    "Cancelled"
];

const PAYMENT_STATUSES = ["Paid", "Unpaid"];
const PAYMENT_METHODS = ["Cash", "UPI", "Card"];
const ORDER_TYPES = ["Dine-in", "Takeaway", "Online"];

const round = (value) => Number((value || 0).toFixed(2));

const isValidObjectId = (value) =>
    mongoose.Types.ObjectId.isValid(value);

const getRestaurantId = (req) => {
    const restaurantId =
        req.user?.restaurant?._id ||
        req.user?.restaurant ||
        null;

    if (!restaurantId || !isValidObjectId(restaurantId)) {
        const error = new Error(
            "Your account is not linked to a valid restaurant."
        );
        error.statusCode = 403;
        throw error;
    }

    return new mongoose.Types.ObjectId(restaurantId);
};

const getISTDate = () => {
    const now = new Date();

    return new Date(
        now.toLocaleString("en-US", {
            timeZone: "Asia/Kolkata"
        })
    );
};

const getNextDay = (date) => {
    const result = new Date(date);
    result.setDate(result.getDate() + 1);
    return result;
};

const getDateFilter = (query) => {
    const now = getISTDate();

    let startDate = null;
    let endDate = null;

    if (query.dateRange === "today") {
        startDate = new Date(now);
        startDate.setHours(0, 0, 0, 0);
    }

    if (query.dateRange === "week") {
        startDate = new Date(now);
        const day = startDate.getDay();

        startDate.setDate(
            startDate.getDate() - (day === 0 ? 6 : day - 1)
        );

        startDate.setHours(0, 0, 0, 0);
    }

    if (query.dateRange === "month") {
        startDate = new Date(
            now.getFullYear(),
            now.getMonth(),
            1
        );
    }

    if (query.dateRange === "year") {
        startDate = new Date(
            now.getFullYear(),
            0,
            1
        );
    }

    if (query.from || query.to) {
        if (!query.from || !query.to) {
            const error = new Error(
                "Both from and to dates are required."
            );
            error.statusCode = 400;
            throw error;
        }

        const from = new Date(`${query.from}T00:00:00`);
        const to = new Date(`${query.to}T00:00:00`);

        if (
            Number.isNaN(from.getTime()) ||
            Number.isNaN(to.getTime()) ||
            from > to
        ) {
            const error = new Error(
                "Invalid custom date range."
            );
            error.statusCode = 400;
            throw error;
        }

        startDate = from;
        endDate = getNextDay(to);
    } else if (startDate) {
        endDate = getNextDay(now);
    }

    if (startDate) {
        startDate = new Date(
            startDate.getTime() - (5.5 * 60 * 60 * 1000)
        );
    }

    if (endDate) {
        endDate = new Date(
            endDate.getTime() - (5.5 * 60 * 60 * 1000)
        );
    }

    return { startDate, endDate };
};

const buildOrderMatch = (
    query,
    restaurantId,
    employeeId = null
) => {
    const match = {
        restaurant: restaurantId
    };

    if (employeeId) {
        match.employee = employeeId;
    } else if (query.employeeId) {
        if (!isValidObjectId(query.employeeId)) {
            const error = new Error("Invalid employee filter.");
            error.statusCode = 400;
            throw error;
        }

        match.employee = new mongoose.Types.ObjectId(
            query.employeeId
        );
    }

    if (query.status) {
        if (!ORDER_STATUSES.includes(query.status)) {
            const error = new Error("Invalid order status filter.");
            error.statusCode = 400;
            throw error;
        }

        match.status = query.status;
    }

    if (query.orderType) {
        if (!ORDER_TYPES.includes(query.orderType)) {
            const error = new Error("Invalid order type filter.");
            error.statusCode = 400;
            throw error;
        }

        match.orderType = query.orderType;
    }

    if (query.paymentStatus) {
        if (!PAYMENT_STATUSES.includes(query.paymentStatus)) {
            const error = new Error("Invalid payment status filter.");
            error.statusCode = 400;
            throw error;
        }

        match.paymentStatus = query.paymentStatus;
    }

    if (query.tableId) {
        if (!isValidObjectId(query.tableId)) {
            const error = new Error("Invalid table filter.");
            error.statusCode = 400;
            throw error;
        }

        match.table = new mongoose.Types.ObjectId(query.tableId);
    }

    if (query.dishId) {
        if (!isValidObjectId(query.dishId)) {
            const error = new Error("Invalid dish filter.");
            error.statusCode = 400;
            throw error;
        }

        match["items.dish"] = new mongoose.Types.ObjectId(
            query.dishId
        );
    }

    const { startDate, endDate } = getDateFilter(query);

    if (startDate || endDate) {
        match.createdAt = {};

        if (startDate) {
            match.createdAt.$gte = startDate;
        }

        if (endDate) {
            match.createdAt.$lt = endDate;
        }
    }

    return match;
};

const getDashboardOrders = async (
    match,
    restaurantId,
    paymentMethod = null
) => {
    const orders = await Order.find(match)
        .populate("employee", "name email")
        .populate("table", "tableNumber name capacity section")
        .sort({ createdAt: -1 })
        .lean();

    if (!orders.length) {
        return [];
    }

    const orderIds = orders.map((order) => order._id);

    const payments = await Payment.find({
        restaurant: restaurantId,
        order: { $in: orderIds },
        status: "Success"
    }).lean();

    const paymentMap = new Map(
        payments.map((payment) => [
            payment.order.toString(),
            payment
        ])
    );

    return orders
        .map((order) => ({
            ...order,
            payment: paymentMap.get(order._id.toString()) || null
        }))
        .filter((order) => {
            if (!paymentMethod) return true;
            return order.payment?.method === paymentMethod;
        });
};

const getPaymentMethodFilter = (query) => {
    if (!query.paymentMethod) return null;

    if (!PAYMENT_METHODS.includes(query.paymentMethod)) {
        const error = new Error("Invalid payment method filter.");
        error.statusCode = 400;
        throw error;
    }

    return query.paymentMethod;
};

const getRevenue = (orders) =>
    round(
        orders.reduce(
            (total, order) =>
                total + (order.payment?.amount || 0),
            0
        )
    );

const getChartData = (orders, type) => {
    const grouped = new Map();

    orders.forEach((order) => {
        if (!order.payment) return;

        const date = new Date(order.payment.createdAt);
        let key;

        if (type === "daily") {
            key = new Intl.DateTimeFormat("en-CA", {
                timeZone: "Asia/Kolkata"
            }).format(date);
        }

        if (type === "weekly") {
            const localDate = new Date(
                date.toLocaleString("en-US", {
                    timeZone: "Asia/Kolkata"
                })
            );

            const day = localDate.getDay();

            localDate.setDate(
                localDate.getDate() - (day === 0 ? 6 : day - 1)
            );

            key = localDate.toISOString().slice(0, 10);
        }

        if (type === "monthly") {
            key = new Intl.DateTimeFormat("en-CA", {
                year: "numeric",
                month: "2-digit",
                timeZone: "Asia/Kolkata"
            }).format(date);
        }

        grouped.set(
            key,
            (grouped.get(key) || 0) + order.payment.amount
        );
    });

    return Array.from(grouped.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([date, revenue]) => ({
            date,
            revenue: round(revenue)
        }));
};

const getDishPerformance = (orders) => {
    const dishes = new Map();

    orders.forEach((order) => {
        if (order.status === "Cancelled") return;

        order.items.forEach((item) => {
            const key = item.dish?.toString() || item.name;

            const existing = dishes.get(key) || {
                dishId: item.dish || null,
                dishName: item.name,
                totalQuantity: 0,
                totalSales: 0,
                totalCost: 0,
                profit: 0
            };

            existing.totalQuantity += item.quantity;
            existing.totalSales += item.subtotal;
            existing.totalCost +=
                (item.costPrice || 0) * item.quantity;

            existing.profit =
                existing.totalSales - existing.totalCost;

            dishes.set(key, existing);
        });
    });

    return Array.from(dishes.values())
        .map((dish) => ({
            ...dish,
            totalSales: round(dish.totalSales),
            totalCost: round(dish.totalCost),
            profit: round(dish.profit)
        }));
};

const getEmployeePerformance = (orders) => {
    const employees = new Map();

    orders.forEach((order) => {
        const employeeId =
            order.employee?._id?.toString() || "unknown";

        const existing = employees.get(employeeId) || {
            employeeId,
            employeeName: order.employee?.name || "Unknown",
            totalOrders: 0,
            completedOrders: 0,
            cancelledOrders: 0,
            paidOrders: 0,
            revenue: 0
        };

        existing.totalOrders += 1;

        if (order.status === "Completed") {
            existing.completedOrders += 1;
        }

        if (order.status === "Cancelled") {
            existing.cancelledOrders += 1;
        }

        if (order.payment) {
            existing.paidOrders += 1;
            existing.revenue += order.payment.amount;
        }

        employees.set(employeeId, existing);
    });

    return Array.from(employees.values())
        .map((employee) => ({
            ...employee,
            revenue: round(employee.revenue)
        }))
        .sort((a, b) => b.revenue - a.revenue);
};

const getTablePerformance = (orders) => {
    const tables = new Map();

    orders.forEach((order) => {
        const tableId =
            order.table?._id?.toString() || "unknown";

        const existing = tables.get(tableId) || {
            tableId,
            tableNumber: order.table?.tableNumber || "Unknown",
            tableName: order.table?.name || "",
            totalOrders: 0,
            completedOrders: 0,
            cancelledOrders: 0,
            revenue: 0
        };

        existing.totalOrders += 1;

        if (order.status === "Completed") {
            existing.completedOrders += 1;
        }

        if (order.status === "Cancelled") {
            existing.cancelledOrders += 1;
        }

        if (order.payment) {
            existing.revenue += order.payment.amount;
        }

        tables.set(tableId, existing);
    });

    return Array.from(tables.values())
        .map((table) => ({
            ...table,
            revenue: round(table.revenue)
        }))
        .sort((a, b) => b.revenue - a.revenue);
};

const getOrderStatistics = (orders) => ({
    total: orders.length,
    pending: orders.filter((o) => o.status === "Pending").length,
    preparing: orders.filter((o) => o.status === "Preparing").length,
    ready: orders.filter((o) => o.status === "Ready").length,
    completed: orders.filter((o) => o.status === "Completed").length,
    cancelled: orders.filter((o) => o.status === "Cancelled").length,
    paid: orders.filter((o) => o.paymentStatus === "Paid").length,
    unpaid: orders.filter((o) => o.paymentStatus === "Unpaid").length
});

const getDashboardResult = async (
    query,
    restaurantId,
    employeeId = null
) => {
    const match = buildOrderMatch(
        query,
        restaurantId,
        employeeId
    );

    const paymentMethod = getPaymentMethodFilter(query);

    const [
        orders,
        totalEmployees,
        totalManagers,
        totalDishes,
        totalTables,
        availableTables,
        occupiedTables,
        reservedTables,
        cleaningTables
    ] = await Promise.all([
        getDashboardOrders(
            match,
            restaurantId,
            paymentMethod
        ),

        employeeId
            ? Promise.resolve(0)
            : User.countDocuments({
                restaurant: restaurantId,
                role: "Employee",
                isActive: true
            }),

        employeeId
            ? Promise.resolve(0)
            : User.countDocuments({
                restaurant: restaurantId,
                role: "Manager",
                isActive: true
            }),

        employeeId
            ? Promise.resolve(0)
            : Dish.countDocuments({
                restaurant: restaurantId
            }),

        employeeId
            ? Promise.resolve(0)
            : Table.countDocuments({
                restaurant: restaurantId,
                isActive: true
            }),

        employeeId
            ? Promise.resolve(0)
            : Table.countDocuments({
                restaurant: restaurantId,
                isActive: true,
                status: "Available"
            }),

        employeeId
            ? Promise.resolve(0)
            : Table.countDocuments({
                restaurant: restaurantId,
                isActive: true,
                status: "Occupied"
            }),

        employeeId
            ? Promise.resolve(0)
            : Table.countDocuments({
                restaurant: restaurantId,
                isActive: true,
                status: "Reserved"
            }),

        employeeId
            ? Promise.resolve(0)
            : Table.countDocuments({
                restaurant: restaurantId,
                isActive: true,
                status: "Cleaning"
            })
    ]);

    const paidOrders = orders.filter(
        (order) => order.paymentStatus === "Paid" && order.payment
    );

    const dishPerformance = getDishPerformance(orders);

    const popularDishes = [...dishPerformance]
        .sort((a, b) => b.totalQuantity - a.totalQuantity)
        .slice(0, 5);

    const mostProfitableDishes = [...dishPerformance]
        .sort((a, b) => b.profit - a.profit)
        .slice(0, 5);

    const recentOrders = orders.slice(0, 10).map((order) => ({
        _id: order._id,
        orderId: order.orderId,
        employee: order.employee,
        table: order.table,
        items: order.items,
        totalAmount: order.totalAmount,
        amountPaid: order.amountPaid,
        status: order.status,
        paymentStatus: order.paymentStatus,
        orderType: order.orderType || "Dine-in",
        orderSource: order.orderSource || "POS",
        createdAt: order.createdAt
    }));

    return {
        stats: {
            totalEmployees,
            totalManagers,
            totalDishes,
            totalTables,
            totalOrders: orders.length,
            totalRevenue: getRevenue(paidOrders),
            totalPayments: paidOrders.length,
            totalUnpaidOrders: orders.filter(
                (order) => order.paymentStatus === "Unpaid"
            ).length
        },

        tableStats: {
            available: availableTables,
            occupied: occupiedTables,
            reserved: reservedTables,
            cleaning: cleaningTables
        },

        orderStats: getOrderStatistics(orders),

        revenue: getRevenue(paidOrders),

        charts: {
            dailyRevenue: getChartData(paidOrders, "daily"),
            weeklyRevenue: getChartData(paidOrders, "weekly"),
            monthlyRevenue: getChartData(paidOrders, "monthly")
        },

        popularDishes,
        mostProfitableDishes,

        employeePerformance: getEmployeePerformance(orders),
        tablePerformance: getTablePerformance(orders),

        recentOrders,

        filters: {
            dateRange: query.dateRange || "all",
            from: query.from || null,
            to: query.to || null,
            status: query.status || "all",
            orderType: query.orderType || "all",
            paymentStatus: query.paymentStatus || "all",
            paymentMethod: query.paymentMethod || "all",
            employeeId: employeeId
                ? employeeId.toString()
                : query.employeeId || "all",
            dishId: query.dishId || "all",
            tableId: query.tableId || "all"
        }
    };
};

export const getManagerDashboard = asyncHandler(
    async (req, res) => {
        const restaurantId = getRestaurantId(req);

        const [
            dashboard,
            employees,
            dishes,
            tables
        ] = await Promise.all([
            getDashboardResult(req.query, restaurantId),

            User.find({
                restaurant: restaurantId,
                role: "Employee",
                isActive: true
            })
                .select("name email")
                .sort({ name: 1 })
                .lean(),

            Dish.find({
                restaurant: restaurantId
            })
                .select("name")
                .sort({ name: 1 })
                .lean(),

            Table.find({
                restaurant: restaurantId,
                isActive: true
            })
                .select("tableNumber name capacity status")
                .sort({ tableNumber: 1 })
                .lean()
        ]);

        res.status(200).json({
            success: true,
            data: {
                ...dashboard,
                filterOptions: {
                    employees,
                    dishes,
                    tables
                }
            }
        });
    }
);

export const getEmployeeDashboard = asyncHandler(
    async (req, res) => {
        const restaurantId = getRestaurantId(req);

        const dashboard = await getDashboardResult(
            req.query,
            restaurantId,
            req.user._id
        );

        res.status(200).json({
            success: true,
            data: dashboard
        });
    }
);
