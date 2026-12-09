
import mongoose from "mongoose";

const diningSessionSchema = new mongoose.Schema(
    {
        table: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Table",
            required: true
        },
        openedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        customerCount: {
            type: Number,
            required: true,
            min: 1
        },
        customerName: {
            type: String,
            default: "",
            trim: true
        },
        customerPhone: {
            type: String,
            default: "",
            trim: true
        },
        status: {
            type: String,
            enum: ["Active", "Closed"],
            default: "Active"
        },
        openedAt: {
            type: Date,
            default: Date.now
        },
        closedAt: {
            type: Date,
            default: null
        }
    },
    { timestamps: true }
);

const DiningSession = mongoose.model(
    "DiningSession",
    diningSessionSchema
);

export default DiningSession;
