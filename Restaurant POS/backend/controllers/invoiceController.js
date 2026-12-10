
import asyncHandler from "express-async-handler";
import mongoose from "mongoose";
import PDFDocument from "pdfkit";

import Invoice from "../models/Invoice.js";
import Order from "../models/Order.js";
import Payment from "../models/Payment.js";
import RestaurantSettings from "../models/RestaurantSettings.js";

import generateInvoiceId from "../utils/generateInvoiceId.js";

// Check whether user can access an invoice
const checkInvoiceAccess = (invoice, user) => {
    if (user.role === "Manager") return true;

    const employeeId =
        invoice.order?.employee?._id?.toString() ||
        invoice.order?.employee?.toString();

    return employeeId === user._id.toString();
};

// Get successful payments for an order
const getSuccessfulPayments = async (orderId) => {
    return Payment.find({
        order: orderId,
        status: "Success"
    }).sort({ createdAt: 1 });
};

// Create Invoice
export const createInvoice = asyncHandler(async (req, res) => {
    const { orderId } = req.body;

    if (!mongoose.Types.ObjectId.isValid(orderId)) {
        res.status(400);
        throw new Error("Invalid order ID");
    }

    const order = await Order.findById(orderId)
        .populate("diningSession")
        .populate("table");

    if (!order) {
        res.status(404);
        throw new Error("Order not found");
    }

    if (
        req.user.role === "Employee" &&
        order.employee.toString() !== req.user._id.toString()
    ) {
        res.status(403);
        throw new Error("You cannot generate an invoice for this order");
    }

    if (order.status === "Cancelled") {
        res.status(400);
        throw new Error("Invoice cannot be generated for a cancelled order");
    }

    const existingInvoice = await Invoice.findOne({
        order: order._id
    });

    if (existingInvoice) {
        return res.status(200).json({
            success: true,
            message: "Invoice already exists",
            invoice: existingInvoice
        });
    }

    const payments = await getSuccessfulPayments(order._id);

    const paidAmount = Number(
        payments.reduce(
            (total, payment) => total + payment.amount,
            0
        ).toFixed(2)
    );

    const grandTotal = Number(order.totalAmount.toFixed(2));

    if (paidAmount + 0.001 < grandTotal) {
        res.status(400);
        throw new Error(
            "Full payment is required before generating an invoice"
        );
    }

    const paymentMethods = [
        ...new Set(payments.map((payment) => payment.method))
    ];

    let paymentMethod = "Unpaid";

    if (paymentMethods.length === 1) {
        paymentMethod = paymentMethods[0];
    } else if (paymentMethods.length > 1) {
        paymentMethod = "Multiple";
    }

    const latestPayment = payments[payments.length - 1];

    try {
        const invoice = await Invoice.create({
            invoiceNumber: generateInvoiceId(),
            order: order._id,
            payment: latestPayment?._id || null,

            customerName: order.diningSession?.customerName || "",
            customerPhone: order.diningSession?.customerPhone || "",

            table: order.table?._id || order.table || null,

            items: order.items.map((item) => ({
                name: item.name,
                quantity: item.quantity,
                price: item.price,
                gstRate: item.gstRate,
                subtotal: item.subtotal,
                gstAmount: item.gstAmount
            })),

            subtotal: order.subtotal,
            gstAmount: order.gstAmount,
            discountAmount: 0,
            grandTotal,

            paymentMethod,
            paymentStatus: "Paid",
            generatedBy: req.user._id
        });

        return res.status(201).json({
            success: true,
            message: "Invoice generated successfully",
            invoice
        });

    } catch (error) {
        if (error.code === 11000) {
            const invoice = await Invoice.findOne({
                order: order._id
            });

            if (invoice) {
                return res.status(200).json({
                    success: true,
                    message: "Invoice already exists",
                    invoice
                });
            }
        }

        throw error;
    }
});

// Get All Invoices
export const getInvoices = asyncHandler(async (req, res) => {
    let filter = {};

    if (req.user.role === "Employee") {
        const employeeOrders = await Order.find({
            employee: req.user._id
        }).select("_id");

        const orderIds = employeeOrders.map(
            (order) => order._id
        );

        filter = {
            order: { $in: orderIds }
        };
    }

    const invoices = await Invoice.find(filter)
        .populate({
            path: "order",
            select: "orderId status totalAmount employee"
        })
        .populate("table", "tableNumber name")
        .populate("generatedBy", "name email")
        .sort({ createdAt: -1 });

    res.status(200).json({
        success: true,
        count: invoices.length,
        invoices
    });
});

// Get Invoice By ID
export const getInvoiceById = asyncHandler(async (req, res) => {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400);
        throw new Error("Invalid invoice ID");
    }

    const invoice = await Invoice.findById(id)
        .populate({
            path: "order",
            select: "orderId employee status totalAmount subtotal gstAmount items",
            populate: {
                path: "employee",
                select: "name email"
            }
        })
        .populate("table", "tableNumber name")
        .populate("generatedBy", "name email")
        .populate("payment");

    if (!invoice) {
        res.status(404);
        throw new Error("Invoice not found");
    }

    if (!checkInvoiceAccess(invoice, req.user)) {
        res.status(403);
        throw new Error(
            "You are not authorized to view this invoice"
        );
    }

    res.status(200).json({
        success: true,
        invoice
    });
});

// Download Invoice PDF
export const downloadInvoicePDF = asyncHandler(async (req, res) => {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400);
        throw new Error("Invalid invoice ID");
    }

    const invoice = await Invoice.findById(id)
        .populate({
            path: "order",
            select: "orderId employee",
            populate: {
                path: "employee",
                select: "name"
            }
        })
        .populate("table", "tableNumber name")
        .populate("generatedBy", "name");

    if (!invoice) {
        res.status(404);
        throw new Error("Invoice not found");
    }

    if (!checkInvoiceAccess(invoice, req.user)) {
        res.status(403);
        throw new Error(
            "You are not authorized to download this invoice"
        );
    }

    const settings = await RestaurantSettings.findOne();

    const doc = new PDFDocument({
        size: "A4",
        margin: 45,
        bufferPages: true
    });

    res.setHeader("Content-Type", "application/pdf");

    res.setHeader(
        "Content-Disposition",
        `attachment; filename="${invoice.invoiceNumber}.pdf"`
    );

    doc.pipe(res);

    const pageWidth = doc.page.width;
    const left = 45;
    const right = pageWidth - 45;

    // Restaurant Logo
    if (settings?.logo) {
        try {
            const logoResponse = await fetch(settings.logo);

            if (logoResponse.ok) {
                const imageBuffer = Buffer.from(
                    await logoResponse.arrayBuffer()
                );

                doc.image(imageBuffer, left, 40, {
                    fit: [75, 65]
                });
            }
        } catch (error) {
            console.error(
                "Invoice logo could not be loaded:",
                error.message
            );
        }
    }

    // Restaurant Details
    doc.fontSize(19)
        .font("Helvetica-Bold")
        .text(settings?.name || "Restaurant", left + 90, 40);

    doc.fontSize(9)
        .font("Helvetica")
        .text(settings?.address || "", left + 90, 66, {
            width: 280
        });

    doc.text(`Phone: ${settings?.phone || "-"}`, left + 90, 92);
    doc.text(`Email: ${settings?.email || "-"}`, left + 90, 105);

    if (settings?.gstin) {
        doc.text(`GSTIN: ${settings.gstin}`, left + 90, 118);
    }

    doc.fontSize(23)
        .font("Helvetica-Bold")
        .text("TAX INVOICE", left, 155, {
            align: "center",
            width: right - left
        });

    doc.moveTo(left, 190)
        .lineTo(right, 190)
        .stroke();

    // Invoice Details
    doc.fontSize(10).font("Helvetica-Bold");

    doc.text("Invoice Number:", left, 205);
    doc.text("Order ID:", left, 225);
    doc.text("Invoice Date:", left, 245);

    doc.font("Helvetica");

    doc.text(invoice.invoiceNumber, 150, 205);
    doc.text(invoice.order?.orderId || "-", 150, 225);

    doc.text(
        new Date(invoice.createdAt).toLocaleString("en-IN", {
            timeZone: "Asia/Kolkata"
        }),
        150,
        245
    );

    // Customer Details
    doc.font("Helvetica-Bold").text("BILL TO", 350, 205);

    doc.font("Helvetica").text(
        invoice.customerName || "Walk-in Customer",
        350,
        225
    );

    doc.text(`Phone: ${invoice.customerPhone || "-"}`, 350, 245);

    doc.text(
        `Table: ${invoice.table?.tableNumber || "-"}`,
        350,
        265
    );

    doc.moveTo(left, 290)
        .lineTo(right, 290)
        .stroke();

    // Items Table
    let y = 310;

    const columns = {
        item: left,
        quantity: 290,
        price: 345,
        gst: 410,
        total: 490
    };

    doc.font("Helvetica-Bold").fontSize(9);

    doc.text("Item", columns.item, y);
    doc.text("Qty", columns.quantity, y);
    doc.text("Price", columns.price, y);
    doc.text("GST", columns.gst, y);
    doc.text("Amount", columns.total, y);

    y += 22;

    doc.moveTo(left, y - 7)
        .lineTo(right, y - 7)
        .stroke();

    doc.font("Helvetica").fontSize(9);

    for (const item of invoice.items) {
        if (y > 690) {
            doc.addPage();
            y = 55;
        }

        const lineTotal = Number(
            (item.subtotal + item.gstAmount).toFixed(2)
        );

        doc.text(item.name, columns.item, y, {
            width: 220
        });

        doc.text(String(item.quantity), columns.quantity, y);

        doc.text(
            `Rs. ${item.price.toFixed(2)}`,
            columns.price,
            y
        );

        doc.text(`${item.gstRate}%`, columns.gst, y);

        doc.text(
            `Rs. ${lineTotal.toFixed(2)}`,
            columns.total,
            y
        );

        y += 25;
    }

    y += 10;

    if (y > 690) {
        doc.addPage();
        y = 55;
    }

    doc.moveTo(330, y)
        .lineTo(right, y)
        .stroke();

    y += 18;

    // Billing Summary
    const summaryLabelX = 340;
    const summaryValueX = 465;

    const addSummaryRow = (label, value) => {
        doc.font("Helvetica")
            .fontSize(10)
            .text(label, summaryLabelX, y);

        doc.text(
            `Rs. ${Number(value).toFixed(2)}`,
            summaryValueX,
            y,
            {
                width: 85,
                align: "right"
            }
        );

        y += 20;
    };

    addSummaryRow("Subtotal:", invoice.subtotal);
    addSummaryRow("GST:", invoice.gstAmount);
    addSummaryRow("Discount:", invoice.discountAmount);

    doc.moveTo(330, y)
        .lineTo(right, y)
        .stroke();

    y += 12;

    doc.font("Helvetica-Bold")
        .fontSize(12)
        .text("Grand Total:", summaryLabelX, y);

    doc.text(
        `Rs. ${invoice.grandTotal.toFixed(2)}`,
        summaryValueX,
        y,
        {
            width: 85,
            align: "right"
        }
    );

    y += 35;

    doc.font("Helvetica-Bold")
        .fontSize(10)
        .text("Payment Details", left, y);

    y += 20;

    doc.font("Helvetica")
        .fontSize(9)
        .text(
            `Payment Method: ${invoice.paymentMethod}`,
            left,
            y
        );

    doc.text(
        `Payment Status: ${invoice.paymentStatus}`,
        280,
        y
    );

    y += 45;

    doc.moveTo(left, y)
        .lineTo(right, y)
        .stroke();

    y += 15;

    doc.font("Helvetica-Bold")
        .fontSize(11)
        .text("Thank you for visiting!", left, y, {
            align: "center",
            width: right - left
        });

    doc.font("Helvetica")
        .fontSize(8)
        .text(
            "This is a computer-generated invoice.",
            left,
            y + 20,
            {
                align: "center",
                width: right - left
            }
        );

    doc.end();
});
