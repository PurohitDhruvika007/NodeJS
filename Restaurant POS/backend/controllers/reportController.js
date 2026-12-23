
import asyncHandler from "express-async-handler";
import Order from "../models/Order.js";
import Payment from "../models/Payment.js";
import ExcelJS from "exceljs";
import PDFDocument from "pdfkit";

// Get authenticated restaurant ID
const getRestaurantId = (req) => {
    const restaurant = req.user?.restaurant;

    return restaurant?._id || restaurant || null;
};

const requireRestaurantId = (req) => {
    const restaurantId = getRestaurantId(req);

    if (!restaurantId) {
        const error = new Error("Restaurant access not found.");
        error.statusCode = 403;
        throw error;
    }

    return restaurantId;
};

// Create and validate an IST date range
const getDateRange = (startDate, endDate) => {
    if (!startDate && !endDate) {
        return null;
    }

    const parseDate = (date, label) => {
        if (
            typeof date !== "string" ||
            !/^\d{4}-\d{2}-\d{2}$/.test(date)
        ) {
            const error = new Error(`Invalid ${label}. Use YYYY-MM-DD.`);
            error.statusCode = 400;
            throw error;
        }

        const [year, month, day] = date.split("-").map(Number);
        const checkDate = new Date(Date.UTC(year, month - 1, day));

        if (
            checkDate.getUTCFullYear() !== year ||
            checkDate.getUTCMonth() !== month - 1 ||
            checkDate.getUTCDate() !== day
        ) {
            const error = new Error(`Invalid ${label}.`);
            error.statusCode = 400;
            throw error;
        }

        return date;
    };

    const validStart = startDate
        ? parseDate(startDate, "start date")
        : null;

    const validEnd = endDate
        ? parseDate(endDate, "end date")
        : null;

    if (validStart && validEnd && validStart > validEnd) {
        const error = new Error("Start date cannot be after end date.");
        error.statusCode = 400;
        throw error;
    }

    return {
        start: validStart
            ? new Date(`${validStart}T00:00:00.000+05:30`)
            : null,

        end: validEnd
            ? new Date(`${validEnd}T23:59:59.999+05:30`)
            : null
    };
};

// Apply date range to any date field
const getDateFieldFilter = (field, startDate, endDate) => {
    const range = getDateRange(startDate, endDate);

    if (!range) return {};

    const result = {};

    if (range.start || range.end) {
        result[field] = {};

        if (range.start) {
            result[field].$gte = range.start;
        }

        if (range.end) {
            result[field].$lte = range.end;
        }
    }

    return result;
};

// Get orders by order creation date
const getOrderReport = async (
    restaurantId,
    startDate,
    endDate
) => {
    return Order.find({
        restaurant: restaurantId,
        ...getDateFieldFilter("createdAt", startDate, endDate)
    })
        .populate("employee", "name email")
        .populate("table", "tableNumber")
        .sort({ createdAt: -1 });
};

// Get payment collection and refund summary
const getPaymentSummary = async (
    restaurantId,
    startDate,
    endDate
) => {
    const collectionFilter = {
        restaurant: restaurantId,
        ...getDateFieldFilter("createdAt", startDate, endDate),
        status: { $in: ["Success", "Refunded"] }
    };

    const refundFilter = {
        restaurant: restaurantId,
        ...getDateFieldFilter("refundAt", startDate, endDate),
        status: "Refunded"
    };

    const [collectionResult, refundResult] = await Promise.all([
        Payment.aggregate([
            {
                $match: collectionFilter
            },
            {
                $group: {
                    _id: null,
                    totalCollected: {
                        $sum: "$amount"
                    }
                }
            }
        ]),

        Payment.aggregate([
            {
                $match: refundFilter
            },
            {
                $group: {
                    _id: null,
                    totalRefunded: {
                        $sum: "$amount"
                    }
                }
            }
        ])
    ]);

    const totalCollected = Number(
        (collectionResult[0]?.totalCollected || 0).toFixed(2)
    );

    const totalRefunded = Number(
        (refundResult[0]?.totalRefunded || 0).toFixed(2)
    );

    return {
        totalCollected,
        totalRefunded,
        netRevenue: Number(
            (totalCollected - totalRefunded).toFixed(2)
        )
    };
};

// Sales Report
export const getSalesReport = asyncHandler(async (req, res) => {
    const restaurantId = requireRestaurantId(req);
    const { startDate, endDate } = req.query;

    const orders = await getOrderReport(
        restaurantId,
        startDate,
        endDate
    );

    const paymentSummary = await getPaymentSummary(
        restaurantId,
        startDate,
        endDate
    );

    const completedOrders = orders.filter(
        order => order.status === "Completed"
    ).length;

    const cancelledOrders = orders.filter(
        order => order.status === "Cancelled"
    ).length;

    const pendingOrders = orders.filter(
        order => ["Pending", "Preparing", "Ready"].includes(order.status)
    ).length;

    res.status(200).json({
        success: true,
        report: {
            totalOrders: orders.length,
            completedOrders,
            pendingOrders,
            cancelledOrders,
            ...paymentSummary,
            orders
        }
    });
});

// Dish-wise Sales and Profit Report
export const getDishReport = asyncHandler(async (req, res) => {
    const restaurantId = requireRestaurantId(req);
    const { startDate, endDate } = req.query;

    const report = await Order.aggregate([
        {
            $match: {
                restaurant: restaurantId,
                ...getDateFieldFilter("createdAt", startDate, endDate),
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
                },

                totalGST: {
                    $sum: "$items.gstAmount"
                },

                totalCost: {
                    $sum: {
                        $multiply: [
                            "$items.quantity",
                            { $ifNull: ["$items.costPrice", 0] }
                        ]
                    }
                }
            }
        },
        {
            $project: {
                _id: 0,
                dishName: "$_id",
                totalQuantity: 1,

                totalSales: {
                    $round: ["$totalSales", 2]
                },

                totalGST: {
                    $round: ["$totalGST", 2]
                },

                totalCost: {
                    $round: ["$totalCost", 2]
                },

                grossProfit: {
                    $round: [
                        {
                            $subtract: [
                                "$totalSales",
                                "$totalCost"
                            ]
                        },
                        2
                    ]
                }
            }
        },
        {
            $sort: {
                grossProfit: -1
            }
        }
    ]);

    res.status(200).json({
        success: true,
        count: report.length,
        report
    });
});

// Employee-wise Sales and Profit Report
export const getEmployeeReport = asyncHandler(async (req, res) => {
    const restaurantId = requireRestaurantId(req);
    const { startDate, endDate } = req.query;

    const orderDateFilter = getDateFieldFilter(
        "createdAt",
        startDate,
        endDate
    );

    const collectionDateFilter = getDateFieldFilter(
        "createdAt",
        startDate,
        endDate
    );

    const refundDateFilter = getDateFieldFilter(
        "refundAt",
        startDate,
        endDate
    );

    const paidOrderCondition = {
        $and: [
            { $eq: ["$paymentStatus", "Paid"] },
            { $ne: ["$status", "Cancelled"] }
        ]
    };

    const report = await Order.aggregate([
        {
            $match: {
                restaurant: restaurantId,
                ...orderDateFilter
            }
        },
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
                },

                totalSales: {
                    $sum: {
                        $cond: [
                            paidOrderCondition,
                            "$subtotal",
                            0
                        ]
                    }
                },

                totalGST: {
                    $sum: {
                        $cond: [
                            paidOrderCondition,
                            "$gstAmount",
                            0
                        ]
                    }
                },

                totalCost: {
                    $sum: {
                        $cond: [
                            paidOrderCondition,
                            {
                                $reduce: {
                                    input: {
                                        $ifNull: ["$items", []]
                                    },
                                    initialValue: 0,
                                    in: {
                                        $add: [
                                            "$$value",
                                            {
                                                $multiply: [
                                                    "$$this.quantity",
                                                    {
                                                        $ifNull: [
                                                            "$$this.costPrice",
                                                            0
                                                        ]
                                                    }
                                                ]
                                            }
                                        ]
                                    }
                                }
                            },
                            0
                        ]
                    }
                }
            }
        },
        {
            $lookup: {
                from: "users",
                let: {
                    employeeId: "$_id",
                    restaurantId: restaurantId
                },
                pipeline: [
                    {
                        $match: {
                            $expr: {
                                $and: [
                                    { $eq: ["$_id", "$$employeeId"] },
                                    { $eq: ["$restaurant", "$$restaurantId"] }
                                ]
                            }
                        }
                    }
                ],
                as: "employee"
            }
        },
        {
            $unwind: {
                path: "$employee",
                preserveNullAndEmptyArrays: true
            }
        },

        // Payments collected during the selected period
        {
            $lookup: {
                from: "payments",
                let: {
                    employeeId: "$_id",
                    restaurantId: restaurantId
                },
                pipeline: [
                    {
                        $match: {
                            ...collectionDateFilter,
                            status: {
                                $in: ["Success", "Refunded"]
                            },
                            $expr: {
                                $eq: ["$restaurant", "$$restaurantId"]
                            }
                        }
                    },
                    {
                        $lookup: {
                            from: "orders",
                            let: {
                                orderId: "$order",
                                employeeId: "$$employeeId",
                                restaurantId: "$$restaurantId"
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
                                                },
                                                {
                                                    $eq: [
                                                        "$restaurant",
                                                        "$$restaurantId"
                                                    ]
                                                }
                                            ]
                                        }
                                    }
                                },
                                {
                                    $project: {
                                        _id: 1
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
                            }
                        }
                    }
                ],
                as: "collectionSummary"
            }
        },

        // Refunds made during the selected period
        {
            $lookup: {
                from: "payments",
                let: {
                    employeeId: "$_id",
                    restaurantId: restaurantId
                },
                pipeline: [
                    {
                        $match: {
                            ...refundDateFilter,
                            status: "Refunded",
                            refundAt: {
                                $ne: null
                            },
                            $expr: {
                                $eq: ["$restaurant", "$$restaurantId"]
                            }
                        }
                    },
                    {
                        $lookup: {
                            from: "orders",
                            let: {
                                orderId: "$order",
                                employeeId: "$$employeeId",
                                restaurantId: "$$restaurantId"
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
                                                },
                                                {
                                                    $eq: [
                                                        "$restaurant",
                                                        "$$restaurantId"
                                                    ]
                                                }
                                            ]
                                        }
                                    }
                                },
                                {
                                    $project: {
                                        _id: 1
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
                            totalRefunded: {
                                $sum: "$amount"
                            }
                        }
                    }
                ],
                as: "refundSummary"
            }
        },
        {
            $project: {
                employeeName: {
                    $ifNull: ["$employee.name", "Unknown"]
                },

                email: "$employee.email",

                totalOrders: 1,
                completedOrders: 1,
                pendingOrders: 1,
                cancelledOrders: 1,

                totalSales: {
                    $round: ["$totalSales", 2]
                },

                totalGST: {
                    $round: ["$totalGST", 2]
                },

                totalCost: {
                    $round: ["$totalCost", 2]
                },

                totalCollected: {
                    $round: [
                        {
                            $ifNull: [
                                {
                                    $arrayElemAt: [
                                        "$collectionSummary.totalCollected",
                                        0
                                    ]
                                },
                                0
                            ]
                        },
                        2
                    ]
                },

                totalRefunded: {
                    $round: [
                        {
                            $ifNull: [
                                {
                                    $arrayElemAt: [
                                        "$refundSummary.totalRefunded",
                                        0
                                    ]
                                },
                                0
                            ]
                        },
                        2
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
                },

                grossProfit: {
                    $round: [
                        {
                            $subtract: [
                                "$totalSales",
                                "$totalCost"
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
    ]);

    res.status(200).json({
        success: true,
        count: report.length,
        report
    });
});

// GST Report
export const getGSTReport = asyncHandler(async (req, res) => {
    const restaurantId = requireRestaurantId(req);
    const { startDate, endDate } = req.query;

    const report = await Order.aggregate([
        {
            $match: {
                restaurant: restaurantId,
                ...getDateFieldFilter("createdAt", startDate, endDate),
                status: { $ne: "Cancelled" },
                paymentStatus: "Paid"
            }
        },
        {
            $group: {
                _id: null,

                totalTaxableAmount: {
                    $sum: "$subtotal"
                },

                totalGST: {
                    $sum: "$gstAmount"
                },

                totalInvoiceAmount: {
                    $sum: "$totalAmount"
                },

                totalOrders: {
                    $sum: 1
                }
            }
        },
        {
            $project: {
                _id: 0,

                totalTaxableAmount: {
                    $round: ["$totalTaxableAmount", 2]
                },

                totalGST: {
                    $round: ["$totalGST", 2]
                },

                totalInvoiceAmount: {
                    $round: ["$totalInvoiceAmount", 2]
                },

                totalOrders: 1
            }
        }
    ]);

    res.status(200).json({
        success: true,
        report: report[0] || {
            totalTaxableAmount: 0,
            totalGST: 0,
            totalInvoiceAmount: 0,
            totalOrders: 0
        }
    });
});

// Overall Profit Report
export const getProfitReport = asyncHandler(async (req, res) => {
    const restaurantId = requireRestaurantId(req);
    const { startDate, endDate } = req.query;

    const report = await Order.aggregate([
        {
            $match: {
                restaurant: restaurantId,
                ...getDateFieldFilter("createdAt", startDate, endDate),
                status: { $ne: "Cancelled" },
                paymentStatus: "Paid"
            }
        },
        {
            $unwind: "$items"
        },
        {
            $group: {
                _id: null,

                totalQuantitySold: {
                    $sum: "$items.quantity"
                },

                totalSales: {
                    $sum: "$items.subtotal"
                },

                totalGST: {
                    $sum: "$items.gstAmount"
                },

                totalCost: {
                    $sum: {
                        $multiply: [
                            "$items.quantity",
                            { $ifNull: ["$items.costPrice", 0] }
                        ]
                    }
                }
            }
        },
        {
            $project: {
                _id: 0,

                totalQuantitySold: 1,

                totalSales: {
                    $round: ["$totalSales", 2]
                },

                totalGST: {
                    $round: ["$totalGST", 2]
                },

                totalCost: {
                    $round: ["$totalCost", 2]
                },

                grossProfit: {
                    $round: [
                        {
                            $subtract: [
                                "$totalSales",
                                "$totalCost"
                            ]
                        },
                        2
                    ]
                }
            }
        }
    ]);

    res.status(200).json({
        success: true,
        report: report[0] || {
            totalQuantitySold: 0,
            totalSales: 0,
            totalGST: 0,
            totalCost: 0,
            grossProfit: 0
        }
    });
});

// Export Excel Report
export const exportExcelReport = asyncHandler(async (req, res) => {
    const restaurantId = requireRestaurantId(req);
    const { startDate, endDate } = req.query;

    const orders = await getOrderReport(
        restaurantId,
        startDate,
        endDate
    );

    const paymentSummary = await getPaymentSummary(
        restaurantId,
        startDate,
        endDate
    );

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("Sales Report");

    sheet.columns = [
        { header: "Order ID", key: "orderId", width: 22 },
        { header: "Employee", key: "employee", width: 22 },
        { header: "Table", key: "table", width: 12 },
        { header: "Status", key: "status", width: 15 },
        { header: "Subtotal", key: "subtotal", width: 15 },
        { header: "GST", key: "gst", width: 15 },
        { header: "Total", key: "total", width: 15 },
        { header: "Payment Status", key: "payment", width: 18 },
        { header: "Date", key: "date", width: 24 }
    ];

    orders.forEach(order => {
        sheet.addRow({
            orderId: order.orderId,
            employee: order.employee?.name || "N/A",
            table: order.table?.tableNumber || "N/A",
            status: order.status,
            subtotal: order.subtotal,
            gst: order.gstAmount,
            total: order.totalAmount,
            payment: order.paymentStatus,
            date: order.createdAt.toLocaleString("en-IN", {
                timeZone: "Asia/Kolkata"
            })
        });
    });

    sheet.getRow(1).font = { bold: true };
    sheet.getRow(1).alignment = { vertical: "middle" };

    sheet.addRow({});
    sheet.addRow({
        orderId: "Total Collected",
        total: paymentSummary.totalCollected
    });
    sheet.addRow({
        orderId: "Total Refunded",
        total: paymentSummary.totalRefunded
    });
    sheet.addRow({
        orderId: "Net Revenue",
        total: paymentSummary.netRevenue
    });

    res.setHeader(
        "Content-Type",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );

    res.setHeader(
        "Content-Disposition",
        "attachment; filename=restaurant-sales-report.xlsx"
    );

    await workbook.xlsx.write(res);
    res.end();
});

// Export PDF Report
export const exportPDFReport = asyncHandler(async (req, res) => {
    const restaurantId = requireRestaurantId(req);
    const { startDate, endDate } = req.query;

    const orders = await getOrderReport(
        restaurantId,
        startDate,
        endDate
    );

    const paymentSummary = await getPaymentSummary(
        restaurantId,
        startDate,
        endDate
    );

    const completed = orders.filter(
        order => order.status === "Completed"
    ).length;

    const cancelled = orders.filter(
        order => order.status === "Cancelled"
    ).length;

    const pending = orders.filter(
        order => ["Pending", "Preparing", "Ready"].includes(order.status)
    ).length;

    const doc = new PDFDocument({
        margin: 40,
        size: "A4"
    });

    res.setHeader("Content-Type", "application/pdf");

    res.setHeader(
        "Content-Disposition",
        "attachment; filename=restaurant-sales-report.pdf"
    );

    doc.pipe(res);

    doc.fontSize(20)
        .font("Helvetica-Bold")
        .text("Restaurant Sales Report", {
            align: "center"
        });

    doc.moveDown();

    doc.fontSize(10)
        .font("Helvetica")
        .text(`Report Period: ${startDate || "All"} to ${endDate || "All"}`);

    doc.moveDown();

    doc.text(`Total Orders: ${orders.length}`);
    doc.text(`Completed Orders: ${completed}`);
    doc.text(`Pending Orders: ${pending}`);
    doc.text(`Cancelled Orders: ${cancelled}`);

    doc.moveDown();

    doc.text(
        `Total Collected: Rs. ${paymentSummary.totalCollected.toFixed(2)}`
    );

    doc.text(
        `Total Refunded: Rs. ${paymentSummary.totalRefunded.toFixed(2)}`
    );

    doc.text(
        `Net Revenue: Rs. ${paymentSummary.netRevenue.toFixed(2)}`
    );

    doc.moveDown();

    doc.font("Helvetica-Bold").text("Order Details");
    doc.moveDown(0.5);

    doc.font("Helvetica").fontSize(9);

    orders.forEach(order => {
        if (doc.y > 735) {
            doc.addPage();
        }

        doc.text(
            `Order: ${order.orderId} | Employee: ${order.employee?.name || "N/A"} | Total: Rs. ${order.totalAmount.toFixed(2)} | Payment: ${order.paymentStatus} | Status: ${order.status}`
        );
    });

    doc.end();
});
