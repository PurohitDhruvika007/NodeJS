
import mongoose from "mongoose";

const inventorySchema = new mongoose.Schema(
    {
        restaurant: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Restaurant",
            required: true,
            index: true
        },

        itemName: {
            type: String,
            required: [true, "Item name is required"],
            trim: true,
            maxlength: 100
        },

        category: {
            type: String,
            required: [true, "Category is required"],
            trim: true,
            maxlength: 60
        },

        sku: {
            type: String,
            trim: true,
            uppercase: true,
            default: null
        },

        unit: {
            type: String,
            required: true,
            enum: [
                "kg",
                "g",
                "litre",
                "ml",
                "piece",
                "packet",
                "box",
                "bottle",
                "dozen",
                "other"
            ],
            default: "piece"
        },

        currentStock: {
            type: Number,
            required: true,
            default: 0,
            min: 0
        },

        minimumStock: {
            type: Number,
            required: true,
            default: 0,
            min: 0
        },

        maximumStock: {
            type: Number,
            default: null,
            min: 0
        },

        purchasePrice: {
            type: Number,
            default: 0,
            min: 0
        },

        description: {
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

inventorySchema.index(
    { restaurant: 1, itemName: 1 }
);

inventorySchema.index(
    { restaurant: 1, category: 1 }
);

inventorySchema.index(
    { restaurant: 1, sku: 1 },
    {
        unique: true,
        partialFilterExpression: {
            sku: { $type: "string" }
        }
    }
);

inventorySchema.virtual("stockStatus").get(function () {
    if (this.currentStock <= 0) {
        return "Out of Stock";
    }

    if (this.currentStock <= this.minimumStock) {
        return "Low Stock";
    }

    return "In Stock";
});

inventorySchema.set("toJSON", {
    virtuals: true
});

inventorySchema.set("toObject", {
    virtuals: true
});

const Inventory = mongoose.model(
    "Inventory",
    inventorySchema
);

export default Inventory;
