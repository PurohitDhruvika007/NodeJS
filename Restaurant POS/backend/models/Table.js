
import mongoose from "mongoose";

const tableSchema = new mongoose.Schema(
    {
        tableNumber: {
            type: String,
            required: true,
            unique: true,
            trim: true
        },
        currentSession: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "DiningSession",
            default: null
        },
        name: {
            type: String,
            trim: true,
            default: ""
        },
        capacity: {
            type: Number,
            required: true,
            min: 1
        },
        section: {
            type: String,
            default: "Main Hall",
            trim: true
        },
        status: {
            type: String,
            enum: ["Available", "Reserved", "Occupied", "Cleaning"],
            default: "Available"
        },
        isActive: {
            type: Boolean,
            default: true
        }
    },
    { timestamps: true }
);

const Table = mongoose.model("Table", tableSchema);

export default Table;
