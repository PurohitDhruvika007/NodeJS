
import mongoose from "mongoose";

const tableSchema = new mongoose.Schema(
    {
        restaurant: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Restaurant",
            required: true,
            index: true
        },

        tableNumber: {
            type: String,
            required: true,
            trim: true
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

tableSchema.index(
    { restaurant: 1, tableNumber: 1 },
    { unique: true }
);

tableSchema.index({ restaurant: 1, status: 1, isActive: 1 });

const Table = mongoose.model("Table", tableSchema);

export default Table;
