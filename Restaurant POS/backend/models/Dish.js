
import mongoose from "mongoose";

const dishSchema = new mongoose.Schema(
    {
        restaurant: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Restaurant",
            required: true,
            index: true
        },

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

        // Manager's manual availability setting
        isManuallyAvailable: {
            type: Boolean,
            default: true
        },

        // Final availability after checking recipe stock
        isAvailable: {
            type: Boolean,
            default: true
        }
    },
    {
        timestamps: true
    }
);

dishSchema.index({ restaurant: 1, category: 1 });
dishSchema.index({ restaurant: 1, name: 1 });
dishSchema.index({ restaurant: 1, isAvailable: 1 });

const Dish = mongoose.model("Dish", dishSchema);

export default Dish;
