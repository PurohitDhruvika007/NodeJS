
import mongoose from "mongoose";

const dishSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },
        image: {
            type: String,
            default: ""
        },
        imagePublicId: {
            type: String,
            default: ""
        },
        category: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Category",
            required: true
        },
        description: {
            type: String,
            default: ""
        },
        price: {
            type: Number,
            required: true,
            min: 0
        },
        gstRate: {
            type: Number,
            required: true,
            min: 0,
            default: 5
        },
        costPrice: {
            type: Number,
            default: 0,
            min: 0
        },
        isAvailable: {
            type: Boolean,
            default: true
        }
    },
    {
        timestamps: true
    }
);

const Dish = mongoose.model("Dish", dishSchema);

export default Dish;
