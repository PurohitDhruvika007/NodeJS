
import mongoose from "mongoose";

const invoiceItemSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true
        },
        quantity: {
            type: Number,
            required: true,
            min: 1
        },
        price: {
            type: Number,
            required: true,
            min: 0
        },
        gstRate: {
            type: Number,
            required: true,
            min: 0
        },
        subtotal: {
            type: Number,
            required: true,
            min: 0
        },
        gstAmount: {
            type: Number,
            required: true,
            min: 0
        }
    },
    { _id: false }
);

const invoiceSchema = new mongoose.Schema(
    {
        invoiceNumber: {
            type: String,
            required: true,
            unique: true
        },
        order: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Order",
            required: true,
            unique: true
        },
        payment: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Payment",
            default: null
        },
        customerName: {
            type: String,
            default: ""
        },
        customerPhone: {
            type: String,
            default: ""
        },
        table: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Table",
            default: null
        },
        items: {
            type: [invoiceItemSchema],
            required: true
        },
        subtotal: {
            type: Number,
            required: true,
            min: 0
        },
        gstAmount: {
            type: Number,
            required: true,
            min: 0
        },
        discountAmount: {
            type: Number,
            default: 0,
            min: 0
        },
        grandTotal: {
            type: Number,
            required: true,
            min: 0
        },
        paymentMethod: {
            type: String,
            enum: ["Cash", "UPI", "Card", "Multiple", "Unpaid"],
            default: "Unpaid"
        },
        paymentStatus: {
            type: String,
            enum: ["Unpaid", "Partially Paid", "Paid", "Refunded"],
            default: "Unpaid"
        },
        generatedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        }
    },
    { timestamps: true }
);

const Invoice = mongoose.model("Invoice", invoiceSchema);

export default Invoice;
