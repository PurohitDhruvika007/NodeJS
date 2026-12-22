
import asyncHandler from "express-async-handler";
import mongoose from "mongoose";
import PDFDocument from "pdfkit";

import Invoice from "../models/Invoice.js";
import Order from "../models/Order.js";
import Payment from "../models/Payment.js";
import RestaurantSettings from "../models/RestaurantSettings.js";

import generateInvoiceId from "../utils/generateInvoiceId.js";

// --------------------------------------------------
// GET RESTAURANT ID
// --------------------------------------------------

const getRestaurantId = (req) => {
    const restaurantId =
        req.user?.restaurant?._id ||
        req.user?.restaurant;

    if (
        !restaurantId ||
        !mongoose.Types.ObjectId.isValid(restaurantId)
    ) {
        const error = new Error(
            "Your account is not linked to a valid restaurant."
        );
        error.statusCode = 403;
        throw error;
    }

    return restaurantId;
};

// --------------------------------------------------
// CHECK INVOICE ACCESS
// --------------------------------------------------

const checkInvoiceAccess = (invoice, user, restaurantId) => {
    if (!invoice || !user) return false;

    if (
        invoice.restaurant?.toString() !==
        restaurantId.toString()
    ) {
        return false;
    }

    if (user.role === "Manager") {
        return true;
    }

    if (user.role === "Employee") {
        const orderEmployee =
            invoice.order?.employee?._id ||
            invoice.order?.employee;

        return (
            orderEmployee?.toString() ===
            user._id.toString()
        );
    }

    return false;
};

// --------------------------------------------------
// FORMAT DATE
// --------------------------------------------------

const formatDateTime = (date) => {
    if (!date) return "-";

    return new Date(date).toLocaleString("en-IN", {
        timeZone: "Asia/Kolkata",
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true
    });
};

// --------------------------------------------------
// FORMAT CURRENCY
// --------------------------------------------------

const formatCurrency = (amount) => {
    return `Rs. ${Number(amount || 0).toFixed(2)}`;
};

// --------------------------------------------------
// AUTOMATIC INVOICE CREATION AFTER PAYMENT
// --------------------------------------------------

export const createInvoiceForOrder = async ({
    orderId,
    paymentId,
    generatedBy
}) => {
    if (!mongoose.Types.ObjectId.isValid(orderId)) {
        throw new Error("Invalid order ID.");
    }

    const order = await Order.findById(orderId)
        .populate("table");

    if (!order) {
        throw new Error("Order not found.");
    }

    const restaurantId =
        order.restaurant?._id ||
        order.restaurant;

    if (!restaurantId) {
        throw new Error(
            "Order is not linked to a restaurant."
        );
    }

    if (
        order.status !== "Completed" ||
        order.paymentStatus !== "Paid"
    ) {
        throw new Error(
            "Invoice can only be generated for completed and paid orders."
        );
    }

    const existingInvoice = await Invoice.findOne({
        restaurant: restaurantId,
        order: order._id
    });

    if (existingInvoice) {
        return existingInvoice;
    }

    const payment = await Payment.findOne({
        _id: paymentId,
        restaurant: restaurantId,
        order: order._id,
        status: "Success"
    });

    if (!payment) {
        throw new Error("Successful payment not found.");
    }

    if (
        Number(payment.amount) !==
        Number(order.totalAmount)
    ) {
        throw new Error(
            "Payment amount does not match the order total."
        );
    }

    const invoiceItems = (order.items || []).map((item) => ({
        name: item.name,
        quantity: item.quantity,
        price: item.price,
        gstRate: item.gstRate || 0,
        subtotal: item.subtotal,
        gstAmount: item.gstAmount || 0
    }));

    if (!invoiceItems.length) {
        throw new Error("Order has no items.");
    }

    const invoice = await Invoice.create({
        restaurant: restaurantId,

        invoiceNumber: generateInvoiceId(),

        order: order._id,
        payment: payment._id,

        customerName:
            order.customerName || "Walk-in Customer",

        customerPhone:
            order.customerPhone || "",

        customerEmail:
            order.customerEmail || "",

        table: order.table?._id || order.table || null,

        items: invoiceItems,

        subtotal: order.subtotal || 0,

        gstAmount: order.gstAmount || 0,

        discountAmount: order.discountAmount || 0,

        grandTotal: order.totalAmount,

        paymentMethod: payment.method,

        paymentStatus: "Paid",

        transactionReference:
            payment.transactionReference || "",

        generatedBy
    });

    return invoice;
};

// --------------------------------------------------
// CREATE INVOICE MANUALLY
// --------------------------------------------------

export const createInvoice = asyncHandler(
    async (req, res) => {
        const restaurantId = getRestaurantId(req);

        const { orderId } = req.body;

        if (!mongoose.Types.ObjectId.isValid(orderId)) {
            res.status(400);
            throw new Error("Invalid order ID.");
        }

        const order = await Order.findOne({
            _id: orderId,
            restaurant: restaurantId
        });

        if (!order) {
            res.status(404);
            throw new Error("Order not found.");
        }

        if (
            req.user.role === "Employee" &&
            order.employee?.toString() !==
            req.user._id.toString()
        ) {
            res.status(403);
            throw new Error(
                "You are not authorized to create this invoice."
            );
        }

        const payment = await Payment.findOne({
            restaurant: restaurantId,
            order: order._id,
            status: "Success"
        });

        if (!payment) {
            res.status(400);
            throw new Error(
                "Successful payment not found for this order."
            );
        }

        const invoice = await createInvoiceForOrder({
            orderId: order._id,
            paymentId: payment._id,
            generatedBy: req.user._id
        });

        const populatedInvoice = await Invoice.findOne({
            _id: invoice._id,
            restaurant: restaurantId
        })
            .populate({
                path: "order",
                select: "orderId employee status totalAmount createdAt"
            })
            .populate("payment")
            .populate("table", "tableNumber name")
            .populate("generatedBy", "name email");

        res.status(201).json({
            success: true,
            message: "Invoice generated successfully.",
            invoice: populatedInvoice
        });
    }
);

// --------------------------------------------------
// GET ALL INVOICES
// --------------------------------------------------

export const getInvoices = asyncHandler(
    async (req, res) => {
        const restaurantId = getRestaurantId(req);

        let filter = {
            restaurant: restaurantId
        };

        if (req.user.role === "Employee") {
            const employeeOrders = await Order.find({
                restaurant: restaurantId,
                employee: req.user._id
            }).distinct("_id");

            filter.order = {
                $in: employeeOrders
            };
        }

        const invoices = await Invoice.find(filter)
            .populate({
                path: "order",
                select: "orderId status totalAmount employee createdAt"
            })
            .populate("table", "tableNumber name")
            .populate("generatedBy", "name email")
            .populate("payment")
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: invoices.length,
            invoices
        });
    }
);

// --------------------------------------------------
// GET SINGLE INVOICE
// --------------------------------------------------

export const getInvoiceById = asyncHandler(
    async (req, res) => {
        const restaurantId = getRestaurantId(req);

        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            res.status(400);
            throw new Error("Invalid invoice ID.");
        }

        const invoice = await Invoice.findOne({
            _id: id,
            restaurant: restaurantId
        })
            .populate({
                path: "order",
                select:
                    "orderId employee status totalAmount subtotal gstAmount items customerName customerPhone customerEmail createdAt",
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
            throw new Error("Invoice not found.");
        }

        if (
            !checkInvoiceAccess(
                invoice,
                req.user,
                restaurantId
            )
        ) {
            res.status(403);
            throw new Error(
                "You are not authorized to view this invoice."
            );
        }

        const restaurantSettings =
            await RestaurantSettings.findOne({
                restaurant: restaurantId
            }).select(
                "name logo address phone email gstin timezone"
            );

        res.status(200).json({
            success: true,
            invoice,
            restaurantSettings: restaurantSettings || {
                name: "",
                logo: "",
                address: "",
                phone: "",
                email: "",
                gstin: "",
                timezone: "Asia/Kolkata"
            }
        });
    }
);

// --------------------------------------------------
// DOWNLOAD INVOICE PDF
// --------------------------------------------------

export const downloadInvoicePDF = asyncHandler(
    async (req, res) => {
        const restaurantId = getRestaurantId(req);

        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            res.status(400);
            throw new Error("Invalid invoice ID.");
        }

        const invoice = await Invoice.findOne({
            _id: id,
            restaurant: restaurantId
        })
            .populate({
                path: "order",
                select:
                    "orderId employee createdAt customerName customerPhone customerEmail",
                populate: {
                    path: "employee",
                    select: "name"
                }
            })
            .populate("table", "tableNumber name")
            .populate("generatedBy", "name email")
            .populate("payment");

        if (!invoice) {
            res.status(404);
            throw new Error("Invoice not found.");
        }

        if (
            !checkInvoiceAccess(
                invoice,
                req.user,
                restaurantId
            )
        ) {
            res.status(403);
            throw new Error(
                "You are not authorized to download this invoice."
            );
        }

        const settings = await RestaurantSettings.findOne({
            restaurant: restaurantId
        });

        const restaurantName =
            settings?.name || "Restaurant";

        const doc = new PDFDocument({
            size: "A4",
            margin: 45,
            bufferPages: true
        });

        res.setHeader(
            "Content-Type",
            "application/pdf"
        );

        res.setHeader(
            "Content-Disposition",
            `attachment; filename="${invoice.invoiceNumber}.pdf"`
        );

        doc.pipe(res);

        const left = 45;
        const right = 550;

        // RESTAURANT LOGO

        let headerY = 45;

        if (settings?.logo) {
            try {
                const response = await fetch(settings.logo);

                if (response.ok) {
                    const imageBuffer = Buffer.from(
                        await response.arrayBuffer()
                    );

                    doc.image(imageBuffer, left, headerY, {
                        fit: [75, 65]
                    });
                }
            } catch (error) {
                console.error(
                    "Invoice logo loading failed:",
                    error.message
                );
            }
        }

        // RESTAURANT DETAILS

        doc.font("Helvetica-Bold")
            .fontSize(20)
            .text(restaurantName, 135, 48, {
                width: 410
            });

        doc.font("Helvetica")
            .fontSize(9);

        let restaurantY = 75;

        if (settings?.address) {
            doc.text(settings.address, 135, restaurantY, {
                width: 410
            });

            restaurantY += 13;
        }

        if (settings?.phone) {
            doc.text(
                `Phone: ${settings.phone}`,
                135,
                restaurantY
            );

            restaurantY += 13;
        }

        if (settings?.email) {
            doc.text(
                `Email: ${settings.email}`,
                135,
                restaurantY
            );

            restaurantY += 13;
        }

        if (settings?.gstin) {
            doc.text(
                `GSTIN: ${settings.gstin}`,
                135,
                restaurantY
            );

            restaurantY += 13;
        }

        const sectionY = Math.max(restaurantY + 15, 145);

        doc.moveTo(left, sectionY)
            .lineTo(right, sectionY)
            .stroke();

        // INVOICE TITLE

        doc.font("Helvetica-Bold")
            .fontSize(18)
            .text("INVOICE", left, sectionY + 15);

        // INVOICE DETAILS

        const detailY = sectionY + 45;

        doc.font("Helvetica")
            .fontSize(9);

        doc.text("Invoice Number:", left, detailY);
        doc.text("Order Number:", left, detailY + 17);
        doc.text("Order Date:", left, detailY + 34);
        doc.text("Invoice Date:", left, detailY + 51);

        doc.font("Helvetica-Bold");

        doc.text(
            invoice.invoiceNumber,
            145,
            detailY
        );

        doc.text(
            invoice.order?.orderId || "-",
            145,
            detailY + 17
        );

        doc.text(
            formatDateTime(invoice.order?.createdAt),
            145,
            detailY + 34
        );

        doc.text(
            formatDateTime(invoice.createdAt),
            145,
            detailY + 51
        );

        // CUSTOMER DETAILS

        doc.font("Helvetica-Bold")
            .fontSize(11)
            .text("BILL TO", 345, detailY);

        doc.font("Helvetica")
            .fontSize(9);

        doc.text(
            invoice.customerName || "Walk-in Customer",
            345,
            detailY + 19,
            { width: 200 }
        );

        doc.text(
            `Phone: ${invoice.customerPhone || "-"}`,
            345,
            detailY + 35,
            { width: 200 }
        );

        doc.text(
            `Email: ${invoice.customerEmail || "-"}`,
            345,
            detailY + 51,
            { width: 200 }
        );

        doc.text(
            `Table: ${invoice.table?.tableNumber ||
            invoice.table?.name ||
            "-"
            }`,
            345,
            detailY + 67,
            { width: 200 }
        );

        doc.text(
            `Served By: ${invoice.order?.employee?.name ||
            invoice.generatedBy?.name ||
            "-"
            }`,
            345,
            detailY + 83,
            { width: 200 }
        );

        // ITEM TABLE

        const tableY = detailY + 120;

        doc.moveTo(left, tableY)
            .lineTo(right, tableY)
            .stroke();

        doc.font("Helvetica-Bold")
            .fontSize(9);

        doc.text("Item", left, tableY + 10, {
            width: 170
        });

        doc.text("Qty", 225, tableY + 10, {
            width: 35,
            align: "center"
        });

        doc.text("Price", 270, tableY + 10, {
            width: 65,
            align: "right"
        });

        doc.text("GST", 350, tableY + 10, {
            width: 55,
            align: "right"
        });

        doc.text("Amount", 425, tableY + 10, {
            width: 125,
            align: "right"
        });

        let rowY = tableY + 30;

        doc.moveTo(left, rowY - 5)
            .lineTo(right, rowY - 5)
            .stroke();

        doc.font("Helvetica")
            .fontSize(9);

        (invoice.items || []).forEach((item) => {
            if (rowY > 690) {
                doc.addPage();
                rowY = 55;
            }

            doc.text(item.name || "-", left, rowY, {
                width: 170
            });

            doc.text(
                String(item.quantity || 0),
                225,
                rowY,
                {
                    width: 35,
                    align: "center"
                }
            );

            doc.text(
                formatCurrency(item.price),
                270,
                rowY,
                {
                    width: 65,
                    align: "right"
                }
            );

            doc.text(
                `${Number(item.gstRate || 0)}%`,
                350,
                rowY,
                {
                    width: 55,
                    align: "right"
                }
            );

            doc.text(
                formatCurrency(
                    Number(item.subtotal || 0) +
                    Number(item.gstAmount || 0)
                ),
                425,
                rowY,
                {
                    width: 125,
                    align: "right"
                }
            );

            rowY += 25;
        });

        rowY += 5;

        doc.moveTo(left, rowY)
            .lineTo(right, rowY)
            .stroke();

        // TOTALS

        rowY += 15;

        const totalsX = 350;
        const totalsValueX = 445;

        doc.font("Helvetica")
            .fontSize(10);

        doc.text("Subtotal:", totalsX, rowY);

        doc.text(
            formatCurrency(invoice.subtotal),
            totalsValueX,
            rowY,
            {
                width: 105,
                align: "right"
            }
        );

        rowY += 20;

        doc.text("GST:", totalsX, rowY);

        doc.text(
            formatCurrency(invoice.gstAmount),
            totalsValueX,
            rowY,
            {
                width: 105,
                align: "right"
            }
        );

        rowY += 20;

        doc.text("Discount:", totalsX, rowY);

        doc.text(
            formatCurrency(invoice.discountAmount),
            totalsValueX,
            rowY,
            {
                width: 105,
                align: "right"
            }
        );

        rowY += 25;

        doc.moveTo(totalsX, rowY - 5)
            .lineTo(right, rowY - 5)
            .stroke();

        doc.font("Helvetica-Bold")
            .fontSize(12);

        doc.text("Grand Total:", totalsX, rowY + 5);

        doc.text(
            formatCurrency(invoice.grandTotal),
            totalsValueX,
            rowY + 5,
            {
                width: 105,
                align: "right"
            }
        );

        // PAYMENT DETAILS

        rowY += 45;

        if (rowY > 710) {
            doc.addPage();
            rowY = 55;
        }

        doc.font("Helvetica-Bold")
            .fontSize(11)
            .text("PAYMENT DETAILS", left, rowY);

        rowY += 20;

        doc.font("Helvetica")
            .fontSize(9);

        doc.text(
            `Payment Method: ${invoice.paymentMethod || "-"}`,
            left,
            rowY
        );

        doc.text(
            `Payment Status: ${invoice.paymentStatus || "-"}`,
            left,
            rowY + 17
        );

        doc.text(
            `Transaction Reference: ${invoice.transactionReference ||
            invoice.payment?.transactionReference ||
            "-"
            }`,
            left,
            rowY + 34,
            {
                width: 500
            }
        );

        doc.text(
            `Payment Date: ${formatDateTime(
                invoice.payment?.createdAt
            )}`,
            left,
            rowY + 51
        );

        // FOOTER

        doc.moveTo(left, 755)
            .lineTo(right, 755)
            .stroke();

        doc.font("Helvetica-Bold")
            .fontSize(11)
            .text(
                "Thank you for visiting!",
                left,
                770,
                {
                    width: 505,
                    align: "center"
                }
            );

        doc.font("Helvetica")
            .fontSize(8)
            .text(
                restaurantName,
                left,
                787,
                {
                    width: 505,
                    align: "center"
                }
            );

        doc.end();
    }
);
