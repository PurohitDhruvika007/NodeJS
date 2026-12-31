
import mongoose from "mongoose";
import Recipe from "../models/Recipe.js";
import Dish from "../models/Dish.js";
import Inventory from "../models/Inventory.js";
import { syncDishAvailability } from "../utils/dishAvailability.js";

const getRestaurantId = (req) => {
    return (
        req.restaurant?._id ||
        req.restaurant ||
        req.user?.restaurant?._id ||
        req.user?.restaurant
    );
};

const validateRestaurantId = (restaurantId) => {
    return mongoose.Types.ObjectId.isValid(restaurantId);
};

const prepareIngredients = async (ingredients, restaurantId) => {
    if (!Array.isArray(ingredients) || ingredients.length === 0) {
        throw new Error("At least one ingredient is required.");
    }

    const seen = new Set();
    const prepared = [];

    for (const item of ingredients) {
        const inventoryId = item.inventory || item.inventoryId;

        if (!mongoose.Types.ObjectId.isValid(inventoryId)) {
            throw new Error("Invalid inventory item ID.");
        }

        const inventoryKey = String(inventoryId);

        if (seen.has(inventoryKey)) {
            throw new Error("Duplicate ingredients are not allowed.");
        }

        seen.add(inventoryKey);

        const quantity = Number(item.quantity);

        if (!Number.isFinite(quantity) || quantity <= 0) {
            throw new Error("Ingredient quantity must be greater than zero.");
        }

        const inventoryItem = await Inventory.findOne({
            _id: inventoryId,
            restaurant: restaurantId,
            isActive: true
        });

        if (!inventoryItem) {
            throw new Error("Inventory item not found or inactive.");
        }

        const costPerUnit = Number(inventoryItem.purchasePrice || 0);
        const totalCost = Number((quantity * costPerUnit).toFixed(2));

        prepared.push({
            inventory: inventoryItem._id,
            ingredientName: inventoryItem.itemName,
            quantity,
            unit: inventoryItem.unit,
            costPerUnit,
            totalCost
        });
    }

    return prepared;
};

const parseBoolean = (value) => {
    if (value === true || value === "true") return true;
    if (value === false || value === "false") return false;
    return null;
};

// CREATE RECIPE
export const createRecipe = async (req, res) => {
    try {
        const restaurantId = getRestaurantId(req);

        if (!validateRestaurantId(restaurantId)) {
            return res.status(400).json({
                success: false,
                message: "Valid restaurant ID is required."
            });
        }

        const {
            dish,
            ingredients,
            preparationInstructions,
            preparationTime,
            servingSize
        } = req.body;

        if (!mongoose.Types.ObjectId.isValid(dish)) {
            return res.status(400).json({
                success: false,
                message: "Valid dish ID is required."
            });
        }

        const dishItem = await Dish.findOne({
            _id: dish,
            restaurant: restaurantId
        });

        if (!dishItem) {
            return res.status(404).json({
                success: false,
                message: "Dish not found in this restaurant."
            });
        }

        const existingRecipe = await Recipe.findOne({
            restaurant: restaurantId,
            dish: dishItem._id
        });

        if (existingRecipe) {
            return res.status(409).json({
                success: false,
                message: "Recipe already exists for this dish."
            });
        }

        const preparedIngredients = await prepareIngredients(
            ingredients,
            restaurantId
        );

        const totalIngredientCost = Number(
            preparedIngredients.reduce(
                (total, item) => total + item.totalCost,
                0
            ).toFixed(2)
        );

        const parsedPreparationTime =
            preparationTime === undefined || preparationTime === ""
                ? 0
                : Number(preparationTime);

        const parsedServingSize =
            servingSize === undefined || servingSize === ""
                ? 1
                : Number(servingSize);

        if (
            !Number.isFinite(parsedPreparationTime) ||
            parsedPreparationTime < 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid preparation time."
            });
        }

        if (
            !Number.isInteger(parsedServingSize) ||
            parsedServingSize < 1
        ) {
            return res.status(400).json({
                success: false,
                message: "Serving size must be at least 1."
            });
        }

        const recipe = await Recipe.create({
            restaurant: restaurantId,
            dish: dishItem._id,
            dishName: dishItem.name,
            ingredients: preparedIngredients,
            preparationInstructions: preparationInstructions || "",
            preparationTime: parsedPreparationTime,
            servingSize: parsedServingSize,
            totalIngredientCost
        });

        if (
            Number(dishItem.costPrice || 0) === 0
        ) {
            dishItem.costPrice = totalIngredientCost;
            await dishItem.save();
        }

        const updatedDish = await syncDishAvailability(
            dishItem._id,
            restaurantId
        );

        const populatedRecipe = await Recipe.findOne({
            _id: recipe._id,
            restaurant: restaurantId
        })
            .populate("dish", "name price isAvailable")
            .populate(
                "ingredients.inventory",
                "itemName unit currentStock"
            );

        return res.status(201).json({
            success: true,
            message: "Recipe created successfully.",
            recipe: populatedRecipe,
            dish: updatedDish
        });
    } catch (error) {
        return res.status(400).json({
            success: false,
            message: error.message || "Failed to create recipe."
        });
    }
};

// GET ALL RECIPES
export const getRecipes = async (req, res) => {
    try {
        const restaurantId = getRestaurantId(req);

        if (!validateRestaurantId(restaurantId)) {
            return res.status(400).json({
                success: false,
                message: "Valid restaurant ID is required."
            });
        }

        const {
            search = "",
            status = "all",
            page = 1,
            limit = 10
        } = req.query;

        const filter = {
            restaurant: restaurantId
        };

        if (status === "active") {
            filter.isActive = true;
        } else if (status === "inactive") {
            filter.isActive = false;
        } else if (status !== "all") {
            return res.status(400).json({
                success: false,
                message: "Invalid recipe status."
            });
        }

        if (search.trim()) {
            filter.dishName = {
                $regex: search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
                $options: "i"
            };
        }

        const pageNumber = Math.max(Number(page) || 1, 1);
        const limitNumber = Math.min(
            Math.max(Number(limit) || 10, 1),
            100
        );

        const skip = (pageNumber - 1) * limitNumber;

        const [recipes, totalRecipes] = await Promise.all([
            Recipe.find(filter)
                .populate("dish", "name price category isAvailable")
                .populate(
                    "ingredients.inventory",
                    "itemName unit currentStock"
                )
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limitNumber),

            Recipe.countDocuments(filter)
        ]);

        return res.status(200).json({
            success: true,
            count: recipes.length,
            totalRecipes,
            currentPage: pageNumber,
            totalPages: Math.ceil(totalRecipes / limitNumber),
            recipes
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message || "Failed to fetch recipes."
        });
    }
};

// GET RECIPE BY ID
export const getRecipeById = async (req, res) => {
    try {
        const restaurantId = getRestaurantId(req);

        if (!validateRestaurantId(restaurantId)) {
            return res.status(400).json({
                success: false,
                message: "Valid restaurant ID is required."
            });
        }

        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid recipe ID."
            });
        }

        const recipe = await Recipe.findOne({
            _id: req.params.id,
            restaurant: restaurantId
        })
            .populate("dish", "name price category isAvailable")
            .populate(
                "ingredients.inventory",
                "itemName unit currentStock purchasePrice"
            );

        if (!recipe) {
            return res.status(404).json({
                success: false,
                message: "Recipe not found."
            });
        }

        return res.status(200).json({
            success: true,
            recipe
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message || "Failed to fetch recipe."
        });
    }
};

// UPDATE RECIPE
export const updateRecipe = async (req, res) => {
    try {
        const restaurantId = getRestaurantId(req);

        if (!validateRestaurantId(restaurantId)) {
            return res.status(400).json({
                success: false,
                message: "Valid restaurant ID is required."
            });
        }

        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid recipe ID."
            });
        }

        const recipe = await Recipe.findOne({
            _id: req.params.id,
            restaurant: restaurantId
        });

        if (!recipe) {
            return res.status(404).json({
                success: false,
                message: "Recipe not found."
            });
        }

        const oldDishId = recipe.dish.toString();

        const {
            dish,
            ingredients,
            preparationInstructions,
            preparationTime,
            servingSize,
            isActive
        } = req.body;

        if (dish !== undefined) {
            if (!mongoose.Types.ObjectId.isValid(dish)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid dish ID."
                });
            }

            const dishItem = await Dish.findOne({
                _id: dish,
                restaurant: restaurantId
            });

            if (!dishItem) {
                return res.status(404).json({
                    success: false,
                    message: "Dish not found in this restaurant."
                });
            }

            const duplicate = await Recipe.findOne({
                restaurant: restaurantId,
                dish: dishItem._id,
                _id: { $ne: recipe._id }
            });

            if (duplicate) {
                return res.status(409).json({
                    success: false,
                    message: "A recipe already exists for this dish."
                });
            }

            recipe.dish = dishItem._id;
            recipe.dishName = dishItem.name;
        }

        if (ingredients !== undefined) {
            const preparedIngredients = await prepareIngredients(
                ingredients,
                restaurantId
            );

            recipe.ingredients = preparedIngredients;

            recipe.totalIngredientCost = Number(
                preparedIngredients.reduce(
                    (total, item) => total + item.totalCost,
                    0
                ).toFixed(2)
            );
        }

        if (preparationInstructions !== undefined) {
            recipe.preparationInstructions = preparationInstructions;
        }

        if (preparationTime !== undefined) {
            const value = Number(preparationTime);

            if (!Number.isFinite(value) || value < 0) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid preparation time."
                });
            }

            recipe.preparationTime = value;
        }

        if (servingSize !== undefined) {
            const value = Number(servingSize);

            if (!Number.isInteger(value) || value < 1) {
                return res.status(400).json({
                    success: false,
                    message: "Serving size must be at least 1."
                });
            }

            recipe.servingSize = value;
        }

        if (isActive !== undefined) {
            const parsedActive = parseBoolean(isActive);

            if (parsedActive === null) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid recipe active status."
                });
            }

            recipe.isActive = parsedActive;
        }

        await recipe.save();

        // Recalculate both old and new dishes if recipe was reassigned.
        const dishIdsToSync = [
            ...new Set([
                oldDishId,
                recipe.dish.toString()
            ])
        ];

        const syncedDishes = [];

        for (const dishId of dishIdsToSync) {
            const updatedDish = await syncDishAvailability(
                dishId,
                restaurantId
            );

            if (updatedDish) {
                syncedDishes.push(updatedDish);
            }
        }

        const populatedRecipe = await Recipe.findOne({
            _id: recipe._id,
            restaurant: restaurantId
        })
            .populate("dish", "name price isAvailable")
            .populate(
                "ingredients.inventory",
                "itemName unit currentStock"
            );

        return res.status(200).json({
            success: true,
            message: "Recipe updated successfully.",
            recipe: populatedRecipe,
            dishes: syncedDishes
        });
    } catch (error) {
        return res.status(400).json({
            success: false,
            message: error.message || "Failed to update recipe."
        });
    }
};

// DELETE RECIPE (SOFT DELETE)
export const deleteRecipe = async (req, res) => {
    try {
        const restaurantId = getRestaurantId(req);

        if (!validateRestaurantId(restaurantId)) {
            return res.status(400).json({
                success: false,
                message: "Valid restaurant ID is required."
            });
        }

        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid recipe ID."
            });
        }

        const recipe = await Recipe.findOne({
            _id: req.params.id,
            restaurant: restaurantId
        });

        if (!recipe) {
            return res.status(404).json({
                success: false,
                message: "Recipe not found."
            });
        }

        recipe.isActive = false;
        await recipe.save();

        const updatedDish = await syncDishAvailability(
            recipe.dish,
            restaurantId
        );

        return res.status(200).json({
            success: true,
            message: "Recipe deactivated successfully.",
            dish: updatedDish
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message || "Failed to delete recipe."
        });
    }
};
