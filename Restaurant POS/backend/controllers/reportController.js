
import asyncHandler from "express-async-handler";
import Order from "../models/Order.js";
import Payment from "../models/Payment.js";
import ExcelJS from "exceljs";
import PDFDocument from "pdfkit";

const getDateFilter = (startDate, endDate) => {
    const filter = {};

    if (startDate || endDate) {
        filter.createdAt = {};

        if (startDate) {
            const start = new Date(startDate);
            start.setHours(0, 0, 0, 0);
            filter.createdAt.$gte = start;
        }

        if (endDate) {
            const end = new Date(endDate);
            end.setHours(23, 59, 59, 999);
            filter.createdAt.$lte = end;
        }
    }

    return filter;
};

const getOrderReport = async (startDate, endDate) => {
    return Order.find({
        ...getDateFilter(startDate, endDate)
    })
        .populate("employee", "name email")
        .populate("table", "tableNumber")
        .sort({ createdAt: -1 });
};

// @desc Get sales report
// @route GET /api/reports/sales
export const getSalesReport = asyncHandler(async (req, res) => {
    const { startDate, endDate } = req.query;

    const orders = await getOrderReport(startDate, endDate);

    const payments = await Payment.find({
        status: "Success",
        ...getDateFilter(startDate, endDate)
    });

    const totalRevenue = payments.reduce(
        (total, payment) => total + payment.amount,
        0
    );

    const completedOrders = orders.filter(
        order => order.status === "Completed"
    ).length;

    const cancelledOrders = orders.filter(
        order => order.status === "Cancelled"
    ).length;

    res.status(200).json({
        success: true,
        report: {
            totalOrders: orders.length,
            completedOrders,
            cancelledOrders,
            totalRevenue,
            orders
        }
    });
});

// @desc Get dish-wise report
// @route GET /api/reports/dishes
export const getDishReport = asyncHandler(async (req, res) => {
    const { startDate, endDate } = req.query;

    const report = await Order.aggregate([
        { $match: getDateFilter(startDate, endDate) },
        { $match: { status: { $ne: "Cancelled" } } },
        { $unwind: "$items" },
        {
            $group: {
                _id: "$items.name",
                totalQuantity: { $sum: "$items.quantity" },
                totalSales: { $sum: "$items.subtotal" }
            }
        },
        { $sort: { totalQuantity: -1 } }
    ]);

    res.status(200).json({
        success: true,
        count: report.length,
        report
    });
});

// @desc Get employee-wise report
// @route GET /api/reports/employees
export const getEmployeeReport = asyncHandler(async (req, res) => {
    const { startDate, endDate } = req.query;

    const report = await Order.aggregate([
        { $match: getDateFilter(startDate, endDate) },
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
                employeeName: "$employee.name",
                email: "$employee.email",
                totalOrders: 1,
                completedOrders: 1,
                cancelledOrders: 1
            }
        },
        { $sort: { totalOrders: -1 } }
    ]);

    res.status(200).json({
        success: true,
        count: report.length,
        report
    });
});

// @desc Get GST report
// @route GET /api/reports/gst
export const getGSTReport = asyncHandler(async (req, res) => {
    const { startDate, endDate } = req.query;

    const report = await Order.aggregate([
        {
            $match: {
                ...getDateFilter(startDate, endDate),
                status: { $ne: "Cancelled" }
            }
        },
        {
            $group: {
                _id: null,
                totalTaxableAmount: { $sum: "$subtotal" },
                totalGST: { $sum: "$gstAmount" }
            }
        }
    ]);

    res.status(200).json({
        success: true,
        report: report[0] || {
            totalTaxableAmount: 0,
            totalGST: 0
        }
    });
});

// @desc Export reports to Excel
// @route GET /api/reports/export/excel
export const exportExcelReport = asyncHandler(async (req, res) => {
    const { startDate, endDate } = req.query;

    const orders = await getOrderReport(startDate, endDate);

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
        { header: "Date", key: "date", width: 22 }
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
            date: order.createdAt.toLocaleString("en-IN")
        });
    });

    sheet.getRow(1).font = { bold: true };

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

// @desc Export sales report to PDF
// @route GET /api/reports/export/pdf
export const exportPDFReport = asyncHandler(async (req, res) => {
    const { startDate, endDate } = req.query;

    const orders = await getOrderReport(startDate, endDate);

    const doc = new PDFDocument({ margin: 40 });

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
        "Content-Disposition",
        "attachment; filename=restaurant-sales-report.pdf"
    );

    doc.pipe(res);

    doc.fontSize(20).text("Restaurant Sales Report", {
        align: "center"
    });

    doc.moveDown();

    doc.fontSize(10).text(
        `Report Period: ${startDate || "All"} to ${endDate || "All"}`
    );

    doc.moveDown();

    doc.fontSize(11).text(`Total Orders: ${orders.length}`);

    const completed = orders.filter(
        order => order.status === "Completed"
    ).length;

    const cancelled = orders.filter(
        order => order.status === "Cancelled"
    ).length;

    doc.text(`Completed Orders: ${completed}`);
    doc.text(`Cancelled Orders: ${cancelled}`);

    doc.moveDown();

    doc.fontSize(9);

    orders.forEach(order => {
        if (doc.y > 730) {
            doc.addPage();
        }

        doc.text(
            `Order: ${order.orderId} | Employee: ${order.employee?.name || "N/A"} | Total: Rs. ${order.totalAmount} | Status: ${order.status}`
        );
    });

    doc.end();
});
