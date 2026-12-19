
import mongoose from "mongoose";

const orderItemSchema = new mongoose.Schema(
    {
        dish: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Dish",
            required: true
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
            default: 0,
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
            default: 0,
            min: 0
        }
    },
    { _id: true }
);

const kitchenItemSchema = new mongoose.Schema(
    {
        dish: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Dish",
            required: true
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
        status: {
            type: String,
            enum: ["Pending", "Preparing", "Ready"],
            default: "Pending"
        },
        createdAt: {
            type: Date,
            default: Date.now
        },
        readyAt: {
            type: Date,
            default: null
        }
    },
    { timestamps: true }
);

const orderSchema = new mongoose.Schema(
    {
        orderId: {
            type: String,
            required: true,
            unique: true,
            trim: true
        },

        employee: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },

        table: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Table",
            default: null
        },

        orderType: {
            type: String,
            enum: ["Dine-in", "Takeaway"],
            default: "Dine-in",
            required: true
        },

        isPublicOrder: {
            type: Boolean,
            default: false
        },

        acceptedAt: {
            type: Date,
            default: null
        },

        customerName: {
            type: String,
            default: "Walk-in Customer",
            trim: true
        },

        customerPhone: {
            type: String,
            trim: true,
            default: ""
        },

        customerCount: {
            type: Number,
            default: 1,
            min: 1
        },

        items: {
            type: [orderItemSchema],
            required: true,
            validate: {
                validator: (items) => items.length > 0,
                message: "Order must contain at least one item."
            }
        },

        kitchenItems: {
            type: [kitchenItemSchema],
            default: []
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
            enum: [
                "Pending",
                "Preparing",
                "Ready",
                "Completed",
                "Cancelled"
            ],
            default: "Pending"
        },

        paymentStatus: {
            type: String,
            enum: ["Unpaid", "Paid"],
            default: "Unpaid"
        }
    },
    {
        timestamps: true
    }
);

orderSchema.index({ employee: 1, createdAt: -1 });
orderSchema.index({ table: 1, status: 1 });
orderSchema.index({ orderType: 1, status: 1, createdAt: -1 });
orderSchema.index({ paymentStatus: 1, status: 1 });
orderSchema.index({ "kitchenItems.status": 1, createdAt: -1 });
orderSchema.index({
    isPublicOrder: 1,
    employee: 1,
    status: 1,
    createdAt: -1
});

const Order = mongoose.model("Order", orderSchema);

export default Order;
