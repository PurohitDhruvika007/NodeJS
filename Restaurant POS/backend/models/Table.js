
import mongoose from "mongoose";

const tableSchema = new mongoose.Schema(
    {
        tableNumber: {
            type: String,
            required: true,
            unique: true,
            trim: true
        },
        name: {
            type: String,
            default: ""
        },
        capacity: {
            type: Number,
            required: true,
            min: 1
        },
        section: {
            type: String,
            default: "Main Hall"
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
    {
        timestamps: true
    }
);

const Table = mongoose.model("Table", tableSchema);

export default Table;
