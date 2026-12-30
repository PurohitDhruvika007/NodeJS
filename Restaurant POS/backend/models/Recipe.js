import mongoose from "mongoose";

const recipeIngredientSchema = new mongoose.Schema(
    {
        inventory: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Inventory",
            required: true
        },
        ingredientName: {
            type: String,
            required: true,
            trim: true
        },
        quantity: {
            type: Number,
            required: true,
            min: 0.001
        },
        unit: {
            type: String,
            required: true,
            trim: true
        },
        costPerUnit: {
            type: Number,
            default: 0,
            min: 0
        },
        totalCost: {
            type: Number,
            default: 0,
            min: 0
        }
    },
    { _id: true }
);

const recipeSchema = new mongoose.Schema(
    {
        restaurant: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Restaurant",
            required: true,
            index: true
        },
        dish: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Dish",
            required: true
        },
        dishName: {
            type: String,
            required: true,
            trim: true
        },
        ingredients: {
            type: [recipeIngredientSchema],
            required: true,
            validate: {
                validator: (items) => items.length > 0,
                message: "At least one ingredient is required"
            }
        },
        preparationInstructions: {
            type: String,
            trim: true,
            default: ""
        },
        preparationTime: {
            type: Number,
            default: 0,
            min: 0
        },
        servingSize: {
            type: Number,
            default: 1,
            min: 1
        },
        totalIngredientCost: {
            type: Number,
            default: 0,
            min: 0
        },
        isActive: {
            type: Boolean,
            default: true
        }
    },
    { timestamps: true }
);

recipeSchema.index(
    { restaurant: 1, dish: 1 },
    { unique: true }
);

recipeSchema.index({ restaurant: 1, isActive: 1 });

const Recipe = mongoose.model("Recipe", recipeSchema);

export default Recipe;