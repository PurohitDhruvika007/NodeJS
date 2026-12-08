
import mongoose from "mongoose";

const orderItemSchema = new mongoose.Schema({
    dish: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Dish",
        default: null
    },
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
    }
});

const orderSchema = new mongoose.Schema(
    {
        orderId: {
            type: String,
            required: true,
            unique: true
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
        customerName: {
            type: String,
            default: ""
        },
        customerPhone: {
            type: String,
            default: ""
        },
        items: {
            type: [orderItemSchema],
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
        totalAmount: {
            type: Number,
            required: true,
            min: 0
        },
        status: {
            type: String,
            enum: ["Pending", "Preparing", "Ready", "Completed", "Cancelled"],
            default: "Pending"
        },
        paymentStatus: {
            type: String,
            enum: ["Unpaid", "Paid", "Partially Paid", "Refunded"],
            default: "Unpaid"
        }
    },
    {
        timestamps: true
    }
);

const Order = mongoose.model("Order", orderSchema);

export default Order;
