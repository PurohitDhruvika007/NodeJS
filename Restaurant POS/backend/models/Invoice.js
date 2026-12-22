
import mongoose from "mongoose";

const invoiceItemSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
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
            default: 0,
            min: 0
        },
        subtotal: {
            type: Number,
            required: true,
            min: 0
        },
        gstAmount: {
            type: Number,
            default: 0,
            min: 0
        }
    },
    { _id: false }
);

const invoiceSchema = new mongoose.Schema(
    {
        restaurant: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Restaurant",
            default: null,
            index: true
        },

        invoiceNumber: {
            type: String,
            required: true,
            trim: true
        },

        order: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Order",
            required: true
        },

        payment: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Payment",
            required: true
        },

        customerName: {
            type: String,
            default: "Walk-in Customer",
            trim: true
        },

        customerPhone: {
            type: String,
            default: "",
            trim: true
        },

        customerEmail: {
            type: String,
            default: "",
            trim: true,
            lowercase: true
        },

        table: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Table",
            default: null
        },

        items: {
            type: [invoiceItemSchema],
            required: true,
            validate: {
                validator: (items) => items.length > 0,
                message: "Invoice must contain at least one item."
            }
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
            enum: ["Cash", "UPI", "Card"],
            required: true
        },

        paymentStatus: {
            type: String,
            enum: ["Paid"],
            default: "Paid",
            required: true
        },

        transactionReference: {
            type: String,
            default: "",
            trim: true
        },

        generatedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        }
    },
    {
        timestamps: true
    }
);

invoiceSchema.index(
    { restaurant: 1, invoiceNumber: 1 },
    { unique: true }
);

invoiceSchema.index(
    { restaurant: 1, order: 1 },
    { unique: true }
);

invoiceSchema.index(
    { restaurant: 1, payment: 1 },
    { unique: true }
);

invoiceSchema.index({ restaurant: 1, createdAt: -1 });

const Invoice = mongoose.model("Invoice", invoiceSchema);

export default Invoice;
