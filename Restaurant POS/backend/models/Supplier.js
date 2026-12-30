
import mongoose from "mongoose";

const supplierSchema = new mongoose.Schema(
    {
        restaurant: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Restaurant",
            required: true,
            index: true
        },

        supplierName: {
            type: String,
            required: [true, "Supplier name is required"],
            trim: true,
            maxlength: 100
        },

        contactPerson: {
            type: String,
            trim: true,
            maxlength: 100,
            default: ""
        },

        phone: {
            type: String,
            trim: true,
            match: [/^[0-9]{10}$/, "Enter a valid 10-digit phone number"],
            default: ""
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
            maxlength: 500,
            default: ""
        },

        gstin: {
            type: String,
            trim: true,
            uppercase: true,
            default: ""
        },

        openingBalance: {
            type: Number,
            default: 0,
            min: 0
        },

        notes: {
            type: String,
            trim: true,
            maxlength: 500,
            default: ""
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

supplierSchema.index({
    restaurant: 1,
    supplierName: 1
});

supplierSchema.index({
    restaurant: 1,
    isActive: 1
});

const Supplier = mongoose.model(
    "Supplier",
    supplierSchema
);

export default Supplier;
