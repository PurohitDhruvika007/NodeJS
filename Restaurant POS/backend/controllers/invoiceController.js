
import RestaurantSettings from "../models/RestaurantSettings.js";
import asyncHandler from "express-async-handler";
import mongoose from "mongoose";
import Invoice from "../models/Invoice.js";
import Order from "../models/Order.js";
import PDFDocument from "pdfkit";
import Payment from "../models/Payment.js";

const generateInvoiceNumber = () => {
    return `INV-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;
};

// Create Invoice
const createInvoice = asyncHandler(async (req, res) => {
    const { orderId } = req.body;

    if (!mongoose.Types.ObjectId.isValid(orderId)) {
        res.status(400);
        throw new Error("Invalid order ID.");
    }

    const order = await Order.findById(orderId)
        .populate("diningSession")
        .populate("table");

    if (!order) {
        res.status(404);
        throw new Error("Order not found.");
    }

    if (
        req.user.role === "Employee" &&
        order.employee.toString() !== req.user._id.toString()
    ) {
        res.status(403);
        throw new Error("You cannot generate an invoice for another employee's order.");
    }

    if (order.status === "Cancelled") {
        res.status(400);
        throw new Error("Invoice cannot be generated for a cancelled order.");
    }

    const payments = await Payment.find({
        order: order._id,
        status: "Success"
    });

    const paidAmount = payments.reduce(
        (total, payment) => total + payment.amount,
        0
    );

    if (paidAmount < order.totalAmount - 0.001) {
        res.status(400);
        throw new Error("Full payment is required before generating the invoice.");
    }

    const existingInvoice = await Invoice.findOne({ order: order._id });

    if (existingInvoice) {
        res.status(200).json({
            success: true,
            message: "Invoice already exists.",
            invoice: existingInvoice
        });
        return;
    }

    const methods = [...new Set(payments.map(payment => payment.method))];

    const paymentMethod =
        methods.length > 1 ? "Multiple" : methods[0];

    const session = order.diningSession;

    const invoice = await Invoice.create({
        invoiceNumber: generateInvoiceNumber(),
        order: order._id,
        customerName: session?.customerName || "",
        customerPhone: session?.customerPhone || "",
        table: order.table?._id || null,
        items: order.items.map(item => ({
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
        grandTotal: order.totalAmount,
        paymentMethod,
        paymentStatus: "Paid",
        generatedBy: req.user._id
    });

    res.status(201).json({
        success: true,
        message: "Invoice generated successfully.",
        invoice
    });
});

// Get All Invoices
const getInvoices = asyncHandler(async (req, res) => {
    const filter = {};

    if (req.user.role === "Employee") {
        filter.generatedBy = req.user._id;
    }

    const invoices = await Invoice.find(filter)
        .populate("order", "orderId totalAmount")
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
const getInvoiceById = asyncHandler(async (req, res) => {
    const invoice = await Invoice.findById(req.params.id)
        .populate("order", "orderId totalAmount status")
        .populate("table", "tableNumber name")
        .populate("generatedBy", "name email");

    if (!invoice) {
        res.status(404);
        throw new Error("Invoice not found.");
    }

    if (
        req.user.role === "Employee" &&
        (!invoice.generatedBy ||
            invoice.generatedBy._id.toString() !== req.user._id.toString())
    ) {
        res.status(403);
        throw new Error("You cannot access this invoice.");
    }

    res.status(200).json({
        success: true,
        invoice
    });
});

// Download Invoice PDF
const downloadInvoicePDF = asyncHandler(async (req, res) => {
    const invoice = await Invoice.findById(req.params.id)
        .populate("order", "orderId")
        .populate("table", "tableNumber")
        .populate("generatedBy", "name");

    if (!invoice) {
        res.status(404);
        throw new Error("Invoice not found.");
    }

    if (
        req.user.role === "Employee" &&
        (!invoice.generatedBy ||
            invoice.generatedBy._id.toString() !== req.user._id.toString())
    ) {
        res.status(403);
        throw new Error("You cannot download this invoice.");
    }

    // Get Restaurant Settings
    const restaurant = await RestaurantSettings.findOne();

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
        "Content-Disposition",
        `attachment; filename=${invoice.invoiceNumber}.pdf`
    );

    const doc = new PDFDocument({
        margin: 45,
        size: "A4"
    });

    doc.pipe(res);

    // Restaurant Logo
    if (restaurant?.logo) {
        try {
            const response = await fetch(restaurant.logo);

            if (response.ok) {
                const imageBuffer = Buffer.from(
                    await response.arrayBuffer()
                );

                doc.image(imageBuffer, 250, 35, {
                    fit: [90, 65],
                    align: "center"
                });
            }
        } catch (error) {
            console.error("Restaurant logo loading failed:", error.message);
        }
    }

    // Restaurant Details
    doc.moveDown(restaurant?.logo ? 5 : 0);

    doc
        .fontSize(22)
        .font("Helvetica-Bold")
        .text(restaurant?.name || "RESTAURANT POS", {
            align: "center"
        });

    doc.moveDown(0.5);

    doc
        .fontSize(10)
        .font("Helvetica")
        .text(restaurant?.address || "Restaurant Address", {
            align: "center"
        });

    doc.text(
        `Phone: ${restaurant?.phone || "Not Provided"}`,
        { align: "center" }
    );

    if (restaurant?.email) {
        doc.text(`Email: ${restaurant.email}`, {
            align: "center"
        });
    }

    if (restaurant?.gstin) {
        doc.text(`GSTIN: ${restaurant.gstin}`, {
            align: "center"
        });
    }

    doc.moveDown();

    doc
        .fontSize(12)
        .font("Helvetica-Bold")
        .text("RESTAURANT INVOICE", {
            align: "center"
        });

    doc.moveDown();

    // Invoice Details
    doc.fontSize(11).font("Helvetica-Bold");

    doc.text(`Invoice No: ${invoice.invoiceNumber}`);
    doc.text(`Order ID: ${invoice.order?.orderId || ""}`);
    doc.text(`Customer: ${invoice.customerName || "Walk-in Customer"}`);
    doc.text(`Phone: ${invoice.customerPhone || "N/A"}`);
    doc.text(`Table: ${invoice.table?.tableNumber || "N/A"}`);
    doc.text(`Date: ${invoice.createdAt.toLocaleString("en-IN")}`);

    doc.moveDown();

    // Items
    doc.font("Helvetica-Bold");
    doc.text("ITEMS");

    doc.moveDown(0.5);

    doc.font("Helvetica");

    invoice.items.forEach((item, index) => {
        doc.text(`${index + 1}. ${item.name}`);

        doc.text(
            `Qty: ${item.quantity} | Price: Rs. ${item.price.toFixed(2)} | GST: ${item.gstRate}%`
        );

        doc.text(`Subtotal: Rs. ${item.subtotal.toFixed(2)}`);
        doc.text(`GST Amount: Rs. ${item.gstAmount.toFixed(2)}`);

        doc.moveDown(0.5);
    });

    doc.moveDown();

    // Bill Summary
    doc.font("Helvetica-Bold");

    doc.text(`Subtotal: Rs. ${invoice.subtotal.toFixed(2)}`);
    doc.text(`GST: Rs. ${invoice.gstAmount.toFixed(2)}`);
    doc.text(`Discount: Rs. ${invoice.discountAmount.toFixed(2)}`);
    doc.text(`Grand Total: Rs. ${invoice.grandTotal.toFixed(2)}`);

    doc.moveDown();

    // Payment Details
    doc.fontSize(11);

    doc.text(`Payment Method: ${invoice.paymentMethod}`);
    doc.text(`Payment Status: ${invoice.paymentStatus}`);

    doc.moveDown(2);

    // Footer
    doc
        .font("Helvetica")
        .fontSize(10)
        .text("Thank you for visiting!", {
            align: "center"
        });

    doc.end();
});

export {
    createInvoice,
    getInvoices,
    getInvoiceById,
    downloadInvoicePDF
};

