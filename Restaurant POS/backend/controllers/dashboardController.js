
import asyncHandler from "express-async-handler";
import Order from "../models/Order.js";
import User from "../models/User.js";
import Dish from "../models/Dish.js";
import Table from "../models/Table.js";
import Payment from "../models/Payment.js";

const getDateRange = (days) => {
    const now = new Date();

    const istDate = new Date(
        now.toLocaleString("en-US", {
            timeZone: "Asia/Kolkata"
        })
    );

    istDate.setHours(0, 0, 0, 0);
    istDate.setDate(istDate.getDate() - (days - 1));

    // Convert IST midnight to UTC
    return new Date(istDate.getTime() - (5.5 * 60 * 60 * 1000));
};

const getPaymentPipeline = (
    employeeId = null,
    startDate = null,
    groupFormat = null
) => {
    const pipeline = [
        {
            $match: {
                status: {
                    $in: ["Success", "Refunded"]
                },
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
        {
            $unwind: "$orderData"
        }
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

            totalCollected: {
                $sum: "$amount"
            }
        }
    });

    if (groupFormat) {
        pipeline.push({
            $sort: { _id: 1 }
        });
    }

    return pipeline;
};

const getRevenue = async (employeeId = null) => {
    const collectionPipeline = getPaymentPipeline(employeeId);

    const refundPipeline = [
        {
            $match: {
                status: "Refunded",
                refundAt: { $ne: null }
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
        {
            $unwind: "$orderData"
        }
    ];

    if (employeeId) {
        refundPipeline.push({
            $match: {
                "orderData.employee": employeeId
            }
        });
    }

    refundPipeline.push({
        $group: {
            _id: null,
            totalRefunded: {
                $sum: "$amount"
            }
        }
    });

    const [collectionResult, refundResult] = await Promise.all([
        Payment.aggregate(collectionPipeline),
        Payment.aggregate(refundPipeline)
    ]);

    const collected = collectionResult[0]?.totalCollected || 0;
    const refunded = refundResult[0]?.totalRefunded || 0;

    return Number((collected - refunded).toFixed(2));
};

const getRevenueChart = async (
    employeeId,
    startDate,
    groupFormat
) => {
    const collectionPipeline = getPaymentPipeline(
        employeeId,
        startDate,
        groupFormat
    );

    const refundPipeline = [
        {
            $match: {
                status: "Refunded",
                refundAt: { $ne: null },
                ...(startDate ? { refundAt: { $gte: startDate } } : {})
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
        {
            $unwind: "$orderData"
        }
    ];

    if (employeeId) {
        refundPipeline.push({
            $match: {
                "orderData.employee": employeeId
            }
        });
    }

    refundPipeline.push(
        {
            $group: {
                _id: {
                    $dateToString: {
                        format: groupFormat,
                        date: "$refundAt",
                        timezone: "Asia/Kolkata"
                    }
                },
                totalRefunded: {
                    $sum: "$amount"
                }
            }
        },
        {
            $sort: { _id: 1 }
        }
    );

    const [collections, refunds] = await Promise.all([
        Payment.aggregate(collectionPipeline),
        Payment.aggregate(refundPipeline)
    ]);

    const chartMap = new Map();

    collections.forEach(item => {
        chartMap.set(item._id, {
            _id: item._id,
            totalCollected: Number(item.totalCollected.toFixed(2)),
            totalRefunded: 0,
            totalRevenue: Number(item.totalCollected.toFixed(2))
        });
    });

    refunds.forEach(item => {
        const existing = chartMap.get(item._id) || {
            _id: item._id,
            totalCollected: 0,
            totalRefunded: 0,
            totalRevenue: 0
        };

        existing.totalRefunded = Number(item.totalRefunded.toFixed(2));

        existing.totalRevenue = Number(
            (existing.totalCollected - existing.totalRefunded).toFixed(2)
        );

        chartMap.set(item._id, existing);
    });

    return Array.from(chartMap.values()).sort((a, b) =>
        a._id.localeCompare(b._id)
    );
};

// Manager Dashboard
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
        User.countDocuments({
            role: "Employee",
            isActive: true
        }),

        User.countDocuments({
            role: "Manager",
            isActive: true
        }),

        Dish.countDocuments(),

        Table.countDocuments({
            isActive: true
        }),

        Table.countDocuments({
            isActive: true,
            status: "Available"
        }),

        Table.countDocuments({
            isActive: true,
            status: "Occupied"
        }),

        Table.countDocuments({
            isActive: true,
            status: "Reserved"
        }),

        Table.countDocuments({
            isActive: true,
            status: "Cleaning"
        }),

        Order.countDocuments(),

        Order.countDocuments({
            status: "Completed"
        }),

        Order.countDocuments({
            status: "Pending"
        }),

        Order.countDocuments({
            status: "Preparing"
        }),

        Order.countDocuments({
            status: "Ready"
        }),

        Order.countDocuments({
            status: "Cancelled"
        }),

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
                    status: { $ne: "Cancelled" },
                    paymentStatus: "Paid"
                }
            },
            {
                $unwind: "$items"
            },
            {
                $group: {
                    _id: "$items.name",
                    totalQuantity: {
                        $sum: "$items.quantity"
                    },
                    totalSales: {
                        $sum: "$items.subtotal"
                    }
                }
            },
            {
                $sort: {
                    totalQuantity: -1
                }
            },
            {
                $limit: 5
            },
            {
                $project: {
                    _id: 0,
                    dishName: "$_id",
                    totalQuantity: 1,
                    totalSales: {
                        $round: ["$totalSales", 2]
                    }
                }
            }
        ]),

        Order.aggregate([
            {
                $group: {
                    _id: "$employee",

                    totalOrders: {
                        $sum: 1
                    },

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
                                {
                                    $in: [
                                        "$status",
                                        ["Pending", "Preparing", "Ready"]
                                    ]
                                },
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
            {
                $unwind: "$employee"
            },
            {
                $lookup: {
                    from: "payments",
                    let: {
                        employeeId: "$_id"
                    },
                    pipeline: [
                        {
                            $match: {
                                status: {
                                    $in: ["Success", "Refunded"]
                                }
                            }
                        },
                        {
                            $lookup: {
                                from: "orders",
                                let: {
                                    orderId: "$order",
                                    employeeId: "$$employeeId"
                                },
                                pipeline: [
                                    {
                                        $match: {
                                            $expr: {
                                                $and: [
                                                    {
                                                        $eq: [
                                                            "$_id",
                                                            "$$orderId"
                                                        ]
                                                    },
                                                    {
                                                        $eq: [
                                                            "$employee",
                                                            "$$employeeId"
                                                        ]
                                                    }
                                                ]
                                            }
                                        }
                                    }
                                ],
                                as: "matchedOrder"
                            }
                        },
                        {
                            $match: {
                                "matchedOrder.0": {
                                    $exists: true
                                }
                            }
                        },
                        {
                            $group: {
                                _id: null,
                                totalCollected: {
                                    $sum: "$amount"
                                },
                                totalRefunded: {
                                    $sum: {
                                        $cond: [
                                            {
                                                $eq: [
                                                    "$status",
                                                    "Refunded"
                                                ]
                                            },
                                            "$amount",
                                            0
                                        ]
                                    }
                                }
                            }
                        }
                    ],
                    as: "paymentSummary"
                }
            },
            {
                $project: {
                    _id: 0,
                    employeeId: "$employee._id",
                    employeeName: "$employee.name",
                    totalOrders: 1,
                    completedOrders: 1,
                    pendingOrders: 1,
                    cancelledOrders: 1,

                    totalCollected: {
                        $ifNull: [
                            {
                                $arrayElemAt: [
                                    "$paymentSummary.totalCollected",
                                    0
                                ]
                            },
                            0
                        ]
                    },

                    totalRefunded: {
                        $ifNull: [
                            {
                                $arrayElemAt: [
                                    "$paymentSummary.totalRefunded",
                                    0
                                ]
                            },
                            0
                        ]
                    }
                }
            },
            {
                $addFields: {
                    netRevenue: {
                        $round: [
                            {
                                $subtract: [
                                    "$totalCollected",
                                    "$totalRefunded"
                                ]
                            },
                            2
                        ]
                    }
                }
            },
            {
                $sort: {
                    totalOrders: -1
                }
            }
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

// Employee Dashboard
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
        Order.countDocuments({
            employee: employeeId
        }),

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

        Order.find({
            employee: employeeId
        })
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
