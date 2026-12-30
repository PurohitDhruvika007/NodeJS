
import mongoose from "mongoose";

const customerSchema = new mongoose.Schema(
    {
        restaurant: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Restaurant",
            required: true,
            index: true
        },

        customerName: {
            type: String,
            required: true,
            trim: true,
            maxlength: 100
        },

        customerPhone: {
            type: String,
            required: true,
            trim: true
        },

        email: {
            type: String,
            trim: true,
            lowercase: true,
            default: ""
        },

        address: {
            type: String,
            trim: true,
            default: ""
        },

        city: {
            type: String,
            trim: true,
            default: ""
        },

        notes: {
            type: String,
            trim: true,
            default: ""
        },

        tags: {
            type: [String],
            default: []
        },

        source: {
            type: String,
            enum: ["POS", "Public Ordering", "Imported", "Other"],
            default: "POS"
        },

        totalOrders: {
            type: Number,
            default: 0,
            min: 0
        },

        completedOrders: {
            type: Number,
            default: 0,
            min: 0
        },

        cancelledOrders: {
            type: Number,
            default: 0,
            min: 0
        },

        totalSpent: {
            type: Number,
            default: 0,
            min: 0
        },

        firstOrderAt: {
            type: Date,
            default: null
        },

        lastOrderAt: {
            type: Date,
            default: null
        },

        isActive: {
            type: Boolean,
            default: true
        }
    },
    {
        timestamps: true
    }
);

// Same phone can exist in different restaurants,
// but only once within the same restaurant.
customerSchema.index(
    { restaurant: 1, customerPhone: 1 },
    { unique: true }
);

customerSchema.index({
    restaurant: 1,
    customerName: 1
});

customerSchema.index({
    restaurant: 1,
    createdAt: -1
});

customerSchema.index({
    restaurant: 1,
    lastOrderAt: -1
});

const Customer = mongoose.model("Customer", customerSchema);

export default Customer;
