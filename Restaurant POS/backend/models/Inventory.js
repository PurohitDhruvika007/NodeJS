
import mongoose from "mongoose";

const recipeUnitSchema = new mongoose.Schema(
    {
        unit: {
            type: String,
            required: true,
            trim: true,
            lowercase: true
        },

        // Number of recipe units in one inventory stock unit.
        // Example: 1 kg = 1000 g
        // Example: 1 packet = 10 slices
        quantity: {
            type: Number,
            required: true,
            min: 0.000001
        }
    },
    {
        _id: false
    }
);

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
                // Weight
                "mg",
                "g",
                "kg",
                "quintal",
                "tonne",

                // Volume
                "ml",
                "litre",

                // Quantity
                "piece",
                "dozen",

                // Packaging
                "packet",
                "box",
                "bottle",

                // Custom
                "other"
            ],
            default: "piece"
        },

        conversion: {
            enabled: {
                type: Boolean,
                default: false
            },

            // Legacy single-unit conversion support.
            recipeUnit: {
                type: String,
                trim: true,
                lowercase: true,
                default: ""
            },

            // Number of recipe units in one stock unit.
            quantity: {
                type: Number,
                default: 1,
                min: 0.000001
            },

            // Multiple custom recipe-unit conversions.
            // Example: packet -> slices.
            units: {
                type: [recipeUnitSchema],
                default: []
            }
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

        lowStockAlertActive: {
            type: Boolean,
            default: false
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

// Validate custom conversion configuration.
inventorySchema.pre("validate", function () {
    if (!this.conversion?.enabled) {
        return;
    }

    const units = this.conversion.units || [];

    if (
        units.length === 0 &&
        !this.conversion.recipeUnit?.trim()
    ) {
        this.invalidate(
            "conversion.units",
            "At least one recipe unit is required when conversion is enabled."
        );
    }

    const usedUnits = new Set();

    for (const item of units) {
        const normalizedUnit = item.unit?.trim().toLowerCase();

        if (!normalizedUnit) {
            this.invalidate(
                "conversion.units",
                "Recipe unit cannot be empty."
            );
            continue;
        }

        if (normalizedUnit === this.unit) {
            this.invalidate(
                "conversion.units",
                "Recipe unit cannot be the same as the stock unit."
            );
        }

        if (usedUnits.has(normalizedUnit)) {
            this.invalidate(
                "conversion.units",
                `Duplicate recipe unit: ${normalizedUnit}`
            );
        }

        usedUnits.add(normalizedUnit);

        if (
            !Number.isFinite(item.quantity) ||
            item.quantity <= 0
        ) {
            this.invalidate(
                "conversion.units",
                `Conversion quantity for ${normalizedUnit} must be greater than zero.`
            );
        }
    }

    // Validate legacy conversion when used.
    if (
        units.length === 0 &&
        this.conversion.recipeUnit?.trim() &&
        (
            !Number.isFinite(this.conversion.quantity) ||
            this.conversion.quantity <= 0
        )
    ) {
        this.invalidate(
            "conversion.quantity",
            "Conversion quantity must be greater than zero."
        );
    }
});

inventorySchema.index({
    restaurant: 1,
    itemName: 1
});

inventorySchema.index({
    restaurant: 1,
    category: 1
});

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
