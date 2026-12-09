
import mongoose from "mongoose";

const orderItemSchema = new mongoose.Schema(
    {
        dish: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Dish",
            default: null
        },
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
            required: true,
            min: 0
        },
        costPrice: {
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
            required: true,
            min: 0
        }
    },
    { _id: false }
);

const orderSchema = new mongoose.Schema(
    {
        orderId: {
            type: String,
            required: true,
            unique: true
        },
        diningSession: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "DiningSession",
            required: true
        },
        employee: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        table: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Table",
            required: true
        },
        items: {
            type: [orderItemSchema],
            required: true,
            validate: {
                validator: items => items.length > 0,
                message: "An order must contain at least one dish."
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
        totalAmount: {
            type: Number,
            required: true,
            min: 0
        },
        amountPaid: {
            type: Number,
            default: 0,
            min: 0
        },
        status: {
            type: String,
            enum: ["Pending", "Preparing", "Ready", "Completed", "Cancelled"],
            default: "Pending"
        },
        paymentStatus: {
            type: String,
            enum: ["Unpaid", "Partially Paid", "Paid", "Refunded"],
            default: "Unpaid"
        }
    },
    { timestamps: true }
);

const Order = mongoose.model("Order", orderSchema);

export default Order;
