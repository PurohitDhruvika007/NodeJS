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
        restaurant: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Restaurant",
            required: true,
            index: true
        },

        orderId: {
            type: String,
            required: true,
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
            enum: ["Dine-in", "Takeaway", "Online"],
            default: "Dine-in",
            required: true
        },

        orderSource: {
            type: String,
            enum: ["POS", "Direct", "Zomato", "Swiggy"],
            default: "POS"
        },

        isPublicOrder: {
            type: Boolean,
            default: false
        },

        deliveryAddress: {
            type: String,
            trim: true,
            default: ""
        },

        deliveryInstructions: {
            type: String,
            trim: true,
            default: ""
        },

        onlineOrderStatus: {
            type: String,
            enum: [
                "Not Applicable",
                "New",
                "Accepted",
                "Rejected",
                "Preparing",
                "Ready",
                "Picked Up",
                "Delivered"
            ],
            default: "Not Applicable"
        },

        acceptedAt: {
            type: Date,
            default: null
        },

        rejectedAt: {
            type: Date,
            default: null
        },

        pickedUpAt: {
            type: Date,
            default: null
        },

        deliveredAt: {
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

        // Prevents duplicate recipe stock deduction.
        stockDeducted: {
            type: Boolean,
            default: false,
            index: true
        },

        stockDeductedAt: {
            type: Date,
            default: null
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

        paymentMethod: {
            type: String,
            enum: ["Cash", "Online", "UPI", "Card", ""],
            default: ""
        },

        paymentStatus: {
            type: String,
            enum: ["Unpaid", "Paid"],
            default: "Unpaid"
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
        }
    },
    {
        timestamps: true
    }
);

orderSchema.index(
    { restaurant: 1, orderId: 1 },
    { unique: true }
);

orderSchema.index({ restaurant: 1, employee: 1, createdAt: -1 });
orderSchema.index({ restaurant: 1, table: 1, status: 1 });
orderSchema.index({ restaurant: 1, orderType: 1, status: 1, createdAt: -1 });
orderSchema.index({ restaurant: 1, paymentStatus: 1, status: 1 });
orderSchema.index({ restaurant: 1, "kitchenItems.status": 1, createdAt: -1 });

orderSchema.index({
    restaurant: 1,
    isPublicOrder: 1,
    employee: 1,
    status: 1,
    createdAt: -1
});

orderSchema.index({
    restaurant: 1,
    orderSource: 1,
    onlineOrderStatus: 1,
    createdAt: -1
});

orderSchema.index({
    restaurant: 1,
    orderType: 1,
    orderSource: 1,
    createdAt: -1
});

const Order = mongoose.model("Order", orderSchema);

export default Order;