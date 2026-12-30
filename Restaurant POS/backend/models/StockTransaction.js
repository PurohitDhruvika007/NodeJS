
import mongoose from "mongoose";

const stockTransactionSchema = new mongoose.Schema(
    {
        restaurant: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Restaurant",
            required: true,
            index: true
        },

        inventory: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Inventory",
            required: true
        },

        transactionType: {
            type: String,
            required: true,
            enum: [
                "Stock In",
                "Stock Out",
                "Adjustment",
                "Wastage"
            ]
        },

        quantity: {
            type: Number,
            required: true,
            min: [0.001, "Quantity must be greater than zero"]
        },

        previousStock: {
            type: Number,
            required: true,
            min: 0
        },

        newStock: {
            type: Number,
            required: true,
            min: 0
        },

        reason: {
            type: String,
            trim: true,
            maxlength: 300,
            default: ""
        },

        reference: {
            type: String,
            trim: true,
            default: ""
        },

        performedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        transactionDate: {
            type: Date,
            default: Date.now
        }
    },
    {
        timestamps: true
    }
);

stockTransactionSchema.index({
    restaurant: 1,
    inventory: 1,
    transactionDate: -1
});

stockTransactionSchema.index({
    restaurant: 1,
    transactionType: 1,
    transactionDate: -1
});

const StockTransaction = mongoose.model(
    "StockTransaction",
    stockTransactionSchema
);

export default StockTransaction;
