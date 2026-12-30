
import mongoose from "mongoose";

const purchaseItemSchema = new mongoose.Schema(
    {
        inventory: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Inventory",
            required: true
        },

        itemName: {
            type: String,
            required: true,
            trim: true
        },

        quantity: {
            type: Number,
            required: true,
            min: 0.001
        },

        unit: {
            type: String,
            required: true
        },

        purchasePrice: {
            type: Number,
            required: true,
            min: 0
        },

        gstPercentage: {
            type: Number,
            default: 0,
            min: 0,
            max: 100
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
        }
    },
    {
        _id: true
    }
);

const purchaseSchema = new mongoose.Schema(
    {
        restaurant: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Restaurant",
            required: true,
            index: true
        },

        purchaseNumber: {
            type: String,
            required: true,
            trim: true
        },

        supplier: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Supplier",
            required: true
        },

        purchaseDate: {
            type: Date,
            required: true,
            default: Date.now
        },

        items: {
            type: [purchaseItemSchema],
            required: true,
            validate: {
                validator: (items) => items.length > 0,
                message: "At least one purchase item is required."
            }
        },

        subtotal: {
            type: Number,
            required: true,
            min: 0
        },

        totalGST: {
            type: Number,
            default: 0,
            min: 0
        },

        discount: {
            type: Number,
            default: 0,
            min: 0
        },

        grandTotal: {
            type: Number,
            required: true,
            min: 0
        },

        paidAmount: {
            type: Number,
            default: 0,
            min: 0
        },

        dueAmount: {
            type: Number,
            default: 0,
            min: 0
        },

        paymentStatus: {
            type: String,
            enum: [
                "Unpaid",
                "Partially Paid",
                "Paid"
            ],
            default: "Unpaid"
        },

        paymentMethod: {
            type: String,
            enum: [
                "Cash",
                "UPI",
                "Card",
                "Bank Transfer",
                "Cheque",
                "Other"
            ],
            default: "Cash"
        },

        invoiceNumber: {
            type: String,
            trim: true,
            default: ""
        },

        notes: {
            type: String,
            trim: true,
            maxlength: 500,
            default: ""
        },

        purchaseStatus: {
            type: String,
            enum: [
                "Received",
                "Cancelled"
            ],
            default: "Received"
        },

        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        }
    },
    {
        timestamps: true
    }
);

purchaseSchema.index(
    {
        restaurant: 1,
        purchaseNumber: 1
    },
    {
        unique: true
    }
);

purchaseSchema.index({
    restaurant: 1,
    supplier: 1,
    purchaseDate: -1
});

purchaseSchema.index({
    restaurant: 1,
    purchaseStatus: 1
});

const Purchase = mongoose.model(
    "Purchase",
    purchaseSchema
);

export default Purchase;
