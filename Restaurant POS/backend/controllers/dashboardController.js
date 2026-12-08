
import asyncHandler from "express-async-handler";
import Order from "../models/Order.js";
import User from "../models/User.js";
import Dish from "../models/Dish.js";
import Table from "../models/Table.js";

// @desc Get Manager Dashboard Statistics
// @route GET /api/dashboard/manager
export const getManagerDashboard = asyncHandler(async (req, res) => {
    const [
        totalEmployees,
        totalManagers,
        totalDishes,
        totalTables,
        availableTables,
        occupiedTables,
        reservedTables,
        totalOrders,
        completedOrders,
        pendingOrders,
        cancelledOrders,
        revenueResult
    ] = await Promise.all([
        User.countDocuments({ role: "Employee", isActive: true }),
        User.countDocuments({ role: "Manager", isActive: true }),
        Dish.countDocuments(),
        Table.countDocuments(),
        Table.countDocuments({ status: "Available" }),
        Table.countDocuments({ status: "Occupied" }),
        Table.countDocuments({ status: "Reserved" }),
        Order.countDocuments(),
        Order.countDocuments({ status: "Completed" }),
        Order.countDocuments({ status: "Pending" }),
        Order.countDocuments({ status: "Cancelled" }),
        Order.aggregate([
            { $match: { paymentStatus: "Paid" } },
            {
                $group: {
                    _id: null,
                    totalRevenue: { $sum: "$totalAmount" }
                }
            }
        ])
    ]);

    res.status(200).json({
        success: true,
        dashboard: {
            employees: totalEmployees,
            managers: totalManagers,
            dishes: totalDishes,
            tables: {
                total: totalTables,
                available: availableTables,
                occupied: occupiedTables,
                reserved: reservedTables
            },
            orders: {
                total: totalOrders,
                completed: completedOrders,
                pending: pendingOrders,
                cancelled: cancelledOrders
            },
            revenue: revenueResult[0]?.totalRevenue || 0
        }
    });
});

// @desc Get Employee Dashboard Statistics
// @route GET /api/dashboard/employee
export const getEmployeeDashboard = asyncHandler(async (req, res) => {
    const employeeId = req.user._id;

    const [
        totalOrders,
        completedOrders,
        pendingOrders,
        cancelledOrders,
        revenueResult
    ] = await Promise.all([
        Order.countDocuments({ employee: employeeId }),
        Order.countDocuments({
            employee: employeeId,
            status: "Completed"
        }),
        Order.countDocuments({
            employee: employeeId,
            status: "Pending"
        }),
        Order.countDocuments({
            employee: employeeId,
            status: "Cancelled"
        }),
        Order.aggregate([
            {
                $match: {
                    employee: employeeId,
                    paymentStatus: "Paid"
                }
            },
            {
                $group: {
                    _id: null,
                    totalRevenue: { $sum: "$totalAmount" }
                }
            }
        ])
    ]);

    res.status(200).json({
        success: true,
        dashboard: {
            orders: {
                total: totalOrders,
                completed: completedOrders,
                pending: pendingOrders,
                cancelled: cancelledOrders
            },
            revenue: revenueResult[0]?.totalRevenue || 0
        }
    });
});

