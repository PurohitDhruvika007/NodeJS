
import asyncHandler from "express-async-handler";
import mongoose from "mongoose";
import Dish from "../models/Dish.js";
import Category from "../models/Category.js";
import Recipe from "../models/Recipe.js";
import Inventory from "../models/Inventory.js";
import { uploadImage, deleteImage } from "../config/cloudinary.js";
import { syncDishAvailability } from "../utils/dishAvailability.js";

const escapeRegex = (value) => {
    return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

const getRestaurantId = (req) => {
    const restaurantId =
        req.user?.restaurant?._id ||
        req.user?.restaurant;

    if (
        !restaurantId ||
        !mongoose.Types.ObjectId.isValid(restaurantId)
    ) {
        const error = new Error(
            "Your account is not linked to a valid restaurant."
        );
        error.statusCode = 403;
        throw error;
    }

    return restaurantId;
};

const parseRecipePayload = (recipeInput, body) => {
    let recipe = recipeInput;

    if (typeof recipe === "string") {
        try {
            recipe = JSON.parse(recipe);
        } catch {
            const error = new Error("Recipe must contain valid JSON.");
            error.statusCode = 400;
            throw error;
        }
    }

    if (!recipe && body.ingredients !== undefined) {
        let ingredients = body.ingredients;

        if (typeof ingredients === "string") {
            try {
                ingredients = JSON.parse(ingredients);
            } catch {
                const error = new Error("Ingredients must contain valid JSON.");
                error.statusCode = 400;
                throw error;
            }
        }

        recipe = {
            ingredients,
            preparationInstructions: body.preparationInstructions,
            preparationTime: body.preparationTime,
            servingSize: body.servingSize
        };
    }

    if (!recipe) return null;

    if (typeof recipe !== "object" || Array.isArray(recipe)) {
        const error = new Error("Invalid recipe data.");
        error.statusCode = 400;
        throw error;
    }

    return recipe;
};

/**
 * Get conversion factor between inventory stock unit
 * and the unit selected for recipe usage.
 *
 * Example:
 * Inventory unit: kg
 * Recipe unit: g
 * Conversion quantity: 1000
 *
 * One kg contains 1000 g.
 */
const getRecipeUnitDetails = (inventoryItem, requestedUnit) => {
    const stockUnit = String(inventoryItem.unit || "")
        .trim()
        .toLowerCase();

    const recipeUnit = String(requestedUnit || stockUnit)
        .trim()
        .toLowerCase();

    if (!stockUnit || !recipeUnit) {
        const error = new Error(
            `Invalid unit configuration for ${inventoryItem.itemName}.`
        );
        error.statusCode = 400;
        throw error;
    }

    // Recipe uses the original inventory stock unit.
    if (recipeUnit === stockUnit) {
        return {
            unit: stockUnit,
            conversionFactor: 1
        };
    }

    const conversion = inventoryItem.conversion;

    // Recipe uses the configured alternative unit.
    if (
        conversion?.enabled &&
        String(conversion.recipeUnit || "").trim().toLowerCase() === recipeUnit
    ) {
        const conversionFactor = Number(conversion.quantity);

        if (
            !Number.isFinite(conversionFactor) ||
            conversionFactor <= 0
        ) {
            const error = new Error(
                `Invalid conversion configuration for ${inventoryItem.itemName}.`
            );
            error.statusCode = 400;
            throw error;
        }

        return {
            unit: recipeUnit,
            conversionFactor
        };
    }

    const error = new Error(
        `Recipe unit "${requestedUnit}" is not configured for inventory item "${inventoryItem.itemName}".`
    );
    error.statusCode = 400;
    throw error;
};

/**
 * Validate ingredients and calculate their actual recipe costs.
 */
const prepareRecipeIngredients = async (ingredients, restaurantId) => {
    if (!Array.isArray(ingredients) || ingredients.length === 0) {
        const error = new Error(
            "At least one inventory ingredient is required for a recipe."
        );
        error.statusCode = 400;
        throw error;
    }

    const seenInventoryIds = new Set();
    const preparedIngredients = [];
    let totalIngredientCost = 0;

    for (const ingredient of ingredients) {
        const inventoryId =
            ingredient.inventory ||
            ingredient.inventoryId;

        if (
            !inventoryId ||
            !mongoose.Types.ObjectId.isValid(inventoryId)
        ) {
            const error = new Error("Invalid inventory item ID in recipe.");
            error.statusCode = 400;
            throw error;
        }

        const inventoryKey = String(inventoryId);

        if (seenInventoryIds.has(inventoryKey)) {
            const error = new Error(
                "The same inventory item cannot be added twice to one recipe."
            );
            error.statusCode = 400;
            throw error;
        }

        seenInventoryIds.add(inventoryKey);

        const quantity = Number(ingredient.quantity);

        if (!Number.isFinite(quantity) || quantity <= 0) {
            const error = new Error(
                "Every recipe ingredient must have a quantity greater than zero."
            );
            error.statusCode = 400;
            throw error;
        }

        const inventoryItem = await Inventory.findOne({
            _id: inventoryId,
            restaurant: restaurantId,
            isActive: true
        });

        if (!inventoryItem) {
            const error = new Error(
                "One or more inventory ingredients were not found in your restaurant."
            );
            error.statusCode = 400;
            throw error;
        }

        // Use the unit actually selected in the recipe form.
        const requestedUnit =
            ingredient.unit || inventoryItem.unit;

        const unitDetails = getRecipeUnitDetails(
            inventoryItem,
            requestedUnit
        );

        const purchasePrice = Number(
            inventoryItem.purchasePrice || 0
        );

        if (
            !Number.isFinite(purchasePrice) ||
            purchasePrice < 0
        ) {
            const error = new Error(
                `Invalid purchase price for ${inventoryItem.itemName}.`
            );
            error.statusCode = 400;
            throw error;
        }

        // Purchase price is for one inventory stock unit.
        // Divide by conversion factor to get price per recipe unit.
        const costPerUnit = Number(
            (purchasePrice / unitDetails.conversionFactor).toFixed(6)
        );

        const totalCost = Number(
            (quantity * costPerUnit).toFixed(2)
        );

        totalIngredientCost += totalCost;

        preparedIngredients.push({
            inventory: inventoryItem._id,
            ingredientName: inventoryItem.itemName,
            quantity,
            unit: unitDetails.unit,
            costPerUnit,
            totalCost
        });
    }

    return {
        ingredients: preparedIngredients,
        totalIngredientCost: Number(
            totalIngredientCost.toFixed(2)
        )
    };
};

/**
 * Create or update the recipe associated with a dish.
 */
const saveRecipeForDish = async ({
    recipeData,
    dish,
    restaurantId
}) => {
    if (!recipeData) return null;

    const {
        ingredients,
        preparationInstructions,
        preparationTime,
        servingSize
    } = recipeData;

    const prepared = await prepareRecipeIngredients(
        ingredients,
        restaurantId
    );

    const recipeFields = {
        restaurant: restaurantId,
        dish: dish._id,
        dishName: dish.name,
        ingredients: prepared.ingredients,
        totalIngredientCost: prepared.totalIngredientCost,
        preparationInstructions: preparationInstructions || "",
        preparationTime:
            preparationTime === undefined || preparationTime === ""
                ? 0
                : Number(preparationTime),
        servingSize:
            servingSize === undefined || servingSize === ""
                ? 1
                : Number(servingSize)
    };

    if (
        !Number.isFinite(recipeFields.preparationTime) ||
        recipeFields.preparationTime < 0
    ) {
        const error = new Error("Invalid recipe preparation time.");
        error.statusCode = 400;
        throw error;
    }

    if (
        !Number.isFinite(recipeFields.servingSize) ||
        recipeFields.servingSize <= 0
    ) {
        const error = new Error("Invalid recipe serving size.");
        error.statusCode = 400;
        throw error;
    }

    let savedRecipe = await Recipe.findOne({
        restaurant: restaurantId,
        dish: dish._id
    });

    if (savedRecipe) {
        Object.assign(savedRecipe, recipeFields);
        savedRecipe.isActive = true;
        await savedRecipe.save();
    } else {
        savedRecipe = await Recipe.create(recipeFields);
    }

    return savedRecipe;
};

// CREATE DISH
export const createDish = asyncHandler(async (req, res) => {
    const restaurantId = getRestaurantId(req);

    const {
        name,
        category,
        description,
        price,
        gstRate,
        costPrice,
        isAvailable
    } = req.body;

    if (!name || !category || price === undefined) {
        res.status(400);
        throw new Error("Name, category and price are required");
    }

    if (!mongoose.Types.ObjectId.isValid(category)) {
        res.status(400);
        throw new Error("Invalid category ID");
    }

    const numericPrice = Number(price);
    const numericGst = gstRate === undefined ? 5 : Number(gstRate);
    const numericCost = costPrice === undefined ? 0 : Number(costPrice);

    if (
        !Number.isFinite(numericPrice) || numericPrice < 0 ||
        !Number.isFinite(numericGst) || numericGst < 0 ||
        numericGst > 100 ||
        !Number.isFinite(numericCost) || numericCost < 0
    ) {
        res.status(400);
        throw new Error("Invalid price, GST rate or cost price");
    }

    const categoryExists = await Category.findOne({
        _id: category,
        restaurant: restaurantId,
        isActive: true
    });

    if (!categoryExists) {
        res.status(400);
        throw new Error("Valid active category not found");
    }

    const recipeData = parseRecipePayload(req.body.recipe, req.body);

    const manuallyAvailable =
        isAvailable === undefined
            ? true
            : isAvailable === true || isAvailable === "true";

    let image = "";
    let imagePublicId = "";

    if (req.file) {
        const uploadedImage = await uploadImage(
            req.file.buffer,
            req.file.mimetype
        );

        image = uploadedImage.secure_url;
        imagePublicId = uploadedImage.public_id;
    }

    let dish;
    let createdRecipe = null;

    try {
        dish = await Dish.create({
            restaurant: restaurantId,
            name,
            category,
            description,
            price: numericPrice,
            gstRate: numericGst,
            costPrice: numericCost,
            isManuallyAvailable: manuallyAvailable,
            isAvailable: manuallyAvailable,
            image,
            imagePublicId
        });

        if (recipeData) {
            createdRecipe = await saveRecipeForDish({
                recipeData,
                dish,
                restaurantId
            });

            if (costPrice === undefined) {
                dish.costPrice = createdRecipe.totalIngredientCost;
                await dish.save();
            }

            dish = await syncDishAvailability(
                dish._id,
                restaurantId
            );
        }
    } catch (error) {
        if (dish?._id) {
            await Recipe.deleteOne({
                dish: dish._id,
                restaurant: restaurantId
            }).catch(() => { });

            await Dish.deleteOne({
                _id: dish._id,
                restaurant: restaurantId
            }).catch(() => { });
        }

        if (imagePublicId) {
            await deleteImage(imagePublicId).catch(() => { });
        }

        throw error;
    }

    const createdDish = await Dish.findOne({
        _id: dish._id,
        restaurant: restaurantId
    }).populate("category", "name");

    if (createdRecipe) {
        createdRecipe = await Recipe.findOne({
            _id: createdRecipe._id,
            restaurant: restaurantId
        }).populate(
            "ingredients.inventory",
            "itemName unit currentStock conversion purchasePrice"
        );
    }

    res.status(201).json({
        success: true,
        message: createdRecipe
            ? "Dish and recipe created successfully"
            : "Dish created successfully",
        dish: createdDish,
        recipe: createdRecipe
    });
});

// GET ALL DISHES
export const getDishes = asyncHandler(async (req, res) => {
    const restaurantId = getRestaurantId(req);

    const { category, search, availability } = req.query;

    const filter = {
        restaurant: restaurantId
    };

    if (category) {
        if (!mongoose.Types.ObjectId.isValid(category)) {
            res.status(400);
            throw new Error("Invalid category ID");
        }

        filter.category = category;
    }

    if (availability !== undefined) {
        if (!["true", "false"].includes(availability)) {
            res.status(400);
            throw new Error("Invalid availability filter");
        }

        filter.isAvailable = availability === "true";
    }

    if (search?.trim()) {
        filter.name = {
            $regex: escapeRegex(search.trim()),
            $options: "i"
        };
    }

    let dishesQuery = Dish.find(filter)
        .populate("category", "name")
        .sort({ createdAt: -1 });

    if (req.user?.role !== "Manager") {
        dishesQuery = dishesQuery.select("-costPrice -isManuallyAvailable");
    }

    const dishes = await dishesQuery;

    res.status(200).json({
        success: true,
        count: dishes.length,
        dishes
    });
});

// GET SINGLE DISH
export const getDishById = asyncHandler(async (req, res) => {
    const restaurantId = getRestaurantId(req);

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        res.status(400);
        throw new Error("Invalid dish ID");
    }

    const dish = await Dish.findOne({
        _id: req.params.id,
        restaurant: restaurantId
    }).populate("category", "name");

    if (!dish) {
        res.status(404);
        throw new Error("Dish not found");
    }

    const recipe = await Recipe.findOne({
        dish: dish._id,
        restaurant: restaurantId,
        isActive: true
    }).populate(
        "ingredients.inventory",
        "itemName unit currentStock conversion purchasePrice"
    );

    res.status(200).json({
        success: true,
        dish,
        recipe
    });
});

// UPDATE DISH
export const updateDish = asyncHandler(async (req, res) => {
    const restaurantId = getRestaurantId(req);

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        res.status(400);
        throw new Error("Invalid dish ID");
    }

    const dish = await Dish.findOne({
        _id: req.params.id,
        restaurant: restaurantId
    });

    if (!dish) {
        res.status(404);
        throw new Error("Dish not found");
    }

    const {
        name,
        category,
        description,
        price,
        gstRate,
        costPrice,
        isAvailable
    } = req.body;

    if (name !== undefined) {
        dish.name = name;
    }

    if (description !== undefined) {
        dish.description = description;
    }

    if (category !== undefined) {
        if (!mongoose.Types.ObjectId.isValid(category)) {
            res.status(400);
            throw new Error("Invalid category ID");
        }

        const categoryExists = await Category.findOne({
            _id: category,
            restaurant: restaurantId,
            isActive: true
        });

        if (!categoryExists) {
            res.status(400);
            throw new Error("Valid active category not found");
        }

        dish.category = category;
    }

    for (const [field, value] of [
        ["price", price],
        ["gstRate", gstRate],
        ["costPrice", costPrice]
    ]) {
        if (value !== undefined) {
            const number = Number(value);

            if (
                !Number.isFinite(number) ||
                number < 0 ||
                (field === "gstRate" && number > 100)
            ) {
                res.status(400);
                throw new Error(`Invalid ${field}`);
            }

            dish[field] = number;
        }
    }

    if (isAvailable !== undefined) {
        if (
            typeof isAvailable !== "boolean" &&
            !["true", "false"].includes(isAvailable)
        ) {
            res.status(400);
            throw new Error("Invalid availability value");
        }

        dish.isManuallyAvailable =
            isAvailable === true || isAvailable === "true";
    }

    let oldImagePublicId = null;

    if (req.file) {
        const uploadedImage = await uploadImage(
            req.file.buffer,
            req.file.mimetype
        );

        oldImagePublicId = dish.imagePublicId;
        dish.image = uploadedImage.secure_url;
        dish.imagePublicId = uploadedImage.public_id;
    }

    const recipeData = parseRecipePayload(req.body.recipe, req.body);

    let updatedRecipe = null;

    await dish.save();

    if (recipeData) {
        updatedRecipe = await saveRecipeForDish({
            recipeData,
            dish,
            restaurantId
        });

        if (costPrice === undefined) {
            dish.costPrice = updatedRecipe.totalIngredientCost;
            await dish.save();
        }
    }

    const syncedDish = await syncDishAvailability(
        dish._id,
        restaurantId
    );

    if (oldImagePublicId) {
        await deleteImage(oldImagePublicId).catch((error) => {
            console.error("Old dish image deletion failed:", error);
        });
    }

    const updatedDish = await Dish.findOne({
        _id: syncedDish?._id || dish._id,
        restaurant: restaurantId
    }).populate("category", "name");

    if (updatedRecipe) {
        updatedRecipe = await Recipe.findOne({
            _id: updatedRecipe._id,
            restaurant: restaurantId
        }).populate(
            "ingredients.inventory",
            "itemName unit currentStock conversion purchasePrice"
        );
    } else {
        updatedRecipe = await Recipe.findOne({
            dish: dish._id,
            restaurant: restaurantId,
            isActive: true
        }).populate(
            "ingredients.inventory",
            "itemName unit currentStock conversion purchasePrice"
        );
    }

    res.status(200).json({
        success: true,
        message: updatedRecipe
            ? "Dish and recipe updated successfully"
            : "Dish updated successfully",
        dish: updatedDish,
        recipe: updatedRecipe
    });
});

// MANUAL DISH AVAILABILITY
export const updateDishAvailability = asyncHandler(async (req, res) => {
    const restaurantId = getRestaurantId(req);

    const { isAvailable } = req.body;

    if (typeof isAvailable !== "boolean") {
        res.status(400);
        throw new Error("isAvailable must be true or false");
    }

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        res.status(400);
        throw new Error("Invalid dish ID");
    }

    const dish = await Dish.findOne({
        _id: req.params.id,
        restaurant: restaurantId
    });

    if (!dish) {
        res.status(404);
        throw new Error("Dish not found");
    }

    dish.isManuallyAvailable = isAvailable;
    await dish.save();

    const updatedDish = await syncDishAvailability(
        dish._id,
        restaurantId
    );

    res.status(200).json({
        success: true,
        message: updatedDish.isAvailable
            ? "Dish is now available"
            : isAvailable
                ? "Dish is unavailable because recipe stock is insufficient"
                : "Dish manually deactivated",
        dish: updatedDish
    });
});

// DELETE DISH
export const deleteDish = asyncHandler(async (req, res) => {
    const restaurantId = getRestaurantId(req);

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        res.status(400);
        throw new Error("Invalid dish ID");
    }

    const dish = await Dish.findOne({
        _id: req.params.id,
        restaurant: restaurantId
    });

    if (!dish) {
        res.status(404);
        throw new Error("Dish not found");
    }

    if (dish.imagePublicId) {
        await deleteImage(dish.imagePublicId).catch((error) => {
            console.error("Dish image deletion failed:", error);
        });
    }

    await Recipe.updateOne(
        {
            dish: dish._id,
            restaurant: restaurantId
        },
        {
            $set: { isActive: false }
        }
    );

    await dish.deleteOne();

    res.status(200).json({
        success: true,
        message: "Dish and its recipe deleted successfully"
    });
});
