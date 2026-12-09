
import asyncHandler from "express-async-handler";
import Order from "../models/Order.js";
import User from "../models/User.js";
import Dish from "../models/Dish.js";
import Table from "../models/Table.js";
import Payment from "../models/Payment.js";

const getDateRange = (days) => {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - (days - 1));
    return date;
};

const getPaymentPipeline = (employeeId = null, startDate = null, groupFormat = null) => {
    const pipeline = [
        {
            $match: {
                status: "Success",
                ...(startDate ? { createdAt: { $gte: startDate } } : {})
            }
        },
        {
            $lookup: {
                from: "orders",
                localField: "order",
                foreignField: "_id",
                as: "orderData"
            }
        },
        { $unwind: "$orderData" }
    ];

    if (employeeId) {
        pipeline.push({
            $match: {
                "orderData.employee": employeeId
            }
        });
    }

    pipeline.push({
        $group: {
            _id: groupFormat
                ? {
                    $dateToString: {
                        format: groupFormat,
                        date: "$createdAt",
                        timezone: "Asia/Kolkata"
                    }
                }
                : null,
            totalRevenue: { $sum: "$amount" }
        }
    });

    if (groupFormat) {
        pipeline.push({ $sort: { _id: 1 } });
    }

    return pipeline;
};

const getRevenue = async (employeeId = null) => {
    const result = await Payment.aggregate(
        getPaymentPipeline(employeeId)
    );

    return result[0]?.totalRevenue || 0;
};

const getRevenueChart = async (
    employeeId,
    startDate,
    groupFormat
) => {
    return Payment.aggregate(
        getPaymentPipeline(employeeId, startDate, groupFormat)
    );
};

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
        cleaningTables,
        totalOrders,
        completedOrders,
        pendingOrders,
        preparingOrders,
        readyOrders,
        cancelledOrders,
        revenue,
        dailyRevenue,
        weeklyRevenue,
        monthlyRevenue,
        popularDishes,
        employeePerformance,
        recentOrders
    ] = await Promise.all([
        User.countDocuments({ role: "Employee", isActive: true }),

        User.countDocuments({ role: "Manager", isActive: true }),

        Dish.countDocuments(),

        Table.countDocuments({ isActive: true }),

        Table.countDocuments({ isActive: true, status: "Available" }),

        Table.countDocuments({ isActive: true, status: "Occupied" }),

        Table.countDocuments({ isActive: true, status: "Reserved" }),

        Table.countDocuments({ isActive: true, status: "Cleaning" }),

        Order.countDocuments(),

        Order.countDocuments({ status: "Completed" }),

        Order.countDocuments({ status: "Pending" }),

        Order.countDocuments({ status: "Preparing" }),

        Order.countDocuments({ status: "Ready" }),

        Order.countDocuments({ status: "Cancelled" }),

        getRevenue(),

        getRevenueChart(
            null,
            getDateRange(7),
            "%Y-%m-%d"
        ),

        getRevenueChart(
            null,
            getDateRange(56),
            "%G-W%V"
        ),

        getRevenueChart(
            null,
            getDateRange(365),
            "%Y-%m"
        ),

        Order.aggregate([
            {
                $match: {
                    status: { $ne: "Cancelled" }
                }
            },
            { $unwind: "$items" },
            {
                $group: {
                    _id: "$items.name",
                    totalQuantity: { $sum: "$items.quantity" },
                    totalSales: {
                        $sum: "$items.subtotal"
                    }
                }
            },
            { $sort: { totalQuantity: -1 } },
            { $limit: 5 },
            {
                $project: {
                    _id: 0,
                    dishName: "$_id",
                    totalQuantity: 1,
                    totalSales: 1
                }
            }
        ]),

        Order.aggregate([
            {
                $group: {
                    _id: "$employee",
                    totalOrders: { $sum: 1 },
                    completedOrders: {
                        $sum: {
                            $cond: [
                                { $eq: ["$status", "Completed"] },
                                1,
                                0
                            ]
                        }
                    },
                    pendingOrders: {
                        $sum: {
                            $cond: [
                                { $eq: ["$status", "Pending"] },
                                1,
                                0
                            ]
                        }
                    },
                    cancelledOrders: {
                        $sum: {
                            $cond: [
                                { $eq: ["$status", "Cancelled"] },
                                1,
                                0
                            ]
                        }
                    }
                }
            },
            {
                $lookup: {
                    from: "users",
                    localField: "_id",
                    foreignField: "_id",
                    as: "employee"
                }
            },
            { $unwind: "$employee" },
            {
                $project: {
                    _id: 0,
                    employeeId: "$employee._id",
                    employeeName: "$employee.name",
                    totalOrders: 1,
                    completedOrders: 1,
                    pendingOrders: 1,
                    cancelledOrders: 1
                }
            },
            { $sort: { totalOrders: -1 } }
        ]),

        Order.find()
            .populate("employee", "name email")
            .populate("table", "tableNumber name")
            .sort({ createdAt: -1 })
            .limit(8)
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
                reserved: reservedTables,
                cleaning: cleaningTables
            },

            orders: {
                total: totalOrders,
                completed: completedOrders,
                pending: pendingOrders,
                preparing: preparingOrders,
                ready: readyOrders,
                cancelled: cancelledOrders
            },

            revenue,

            charts: {
                dailyRevenue,
                weeklyRevenue,
                monthlyRevenue
            },

            popularDishes,
            employeePerformance,
            recentOrders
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
        preparingOrders,
        readyOrders,
        cancelledOrders,
        revenue,
        dailyRevenue,
        weeklyRevenue,
        monthlyRevenue,
        recentOrders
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
            status: "Preparing"
        }),

        Order.countDocuments({
            employee: employeeId,
            status: "Ready"
        }),

        Order.countDocuments({
            employee: employeeId,
            status: "Cancelled"
        }),

        getRevenue(employeeId),

        getRevenueChart(
            employeeId,
            getDateRange(7),
            "%Y-%m-%d"
        ),

        getRevenueChart(
            employeeId,
            getDateRange(56),
            "%G-W%V"
        ),

        getRevenueChart(
            employeeId,
            getDateRange(365),
            "%Y-%m"
        ),

        Order.find({ employee: employeeId })
            .populate("table", "tableNumber name")
            .sort({ createdAt: -1 })
            .limit(8)
    ]);

    res.status(200).json({
        success: true,
        dashboard: {
            orders: {
                total: totalOrders,
                completed: completedOrders,
                pending: pendingOrders,
                preparing: preparingOrders,
                ready: readyOrders,
                cancelled: cancelledOrders
            },

            revenue,

            charts: {
                dailyRevenue,
                weeklyRevenue,
                monthlyRevenue
            },

            recentOrders
        }
    });
});
