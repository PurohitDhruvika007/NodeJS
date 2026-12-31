
import mongoose from "mongoose";
import Dish from "../models/Dish.js";
import Recipe from "../models/Recipe.js";
import Inventory from "../models/Inventory.js";

const normalizeUnit = (unit) =>
    String(unit || "").trim().toLowerCase();

/**
 * Returns how many recipe units are available
 * in one inventory stock unit.
 */
const getIngredientConversionQuantity = (
    inventoryItem,
    ingredientUnit
) => {
    const stockUnit = normalizeUnit(inventoryItem?.unit);
    const selectedUnit = normalizeUnit(ingredientUnit);

    if (!stockUnit || !selectedUnit) return null;

    // Same stock unit requires no conversion.
    if (stockUnit === selectedUnit) return 1;

    const conversion = inventoryItem?.conversion;

    if (!conversion?.enabled) return null;

    // New multiple-unit conversion support.
    const configuredUnits = Array.isArray(conversion.units)
        ? conversion.units
        : [];

    const matchingUnit = configuredUnits.find(
        (item) =>
            normalizeUnit(item.unit) === selectedUnit
    );

    if (matchingUnit) {
        const quantity = Number(matchingUnit.quantity);

        return Number.isFinite(quantity) && quantity > 0
            ? quantity
            : null;
    }

    // Legacy single-unit conversion support.
    if (
        normalizeUnit(conversion.recipeUnit) === selectedUnit
    ) {
        const quantity = Number(conversion.quantity);

        return Number.isFinite(quantity) && quantity > 0
            ? quantity
            : null;
    }

    return null;
};

/**
 * Recalculate availability for one restaurant-owned dish.
 */
export const syncDishAvailability = async (
    dishId,
    restaurantId
) => {
    if (
        !mongoose.Types.ObjectId.isValid(dishId) ||
        !mongoose.Types.ObjectId.isValid(restaurantId)
    ) {
        return null;
    }

    const dish = await Dish.findOne({
        _id: dishId,
        restaurant: restaurantId
    });

    if (!dish) return null;

    const recipe = await Recipe.findOne({
        dish: dish._id,
        restaurant: restaurantId,
        isActive: true
    });

    // Without an active recipe, use manual availability.
    if (!recipe || !recipe.ingredients?.length) {
        dish.isAvailable = Boolean(
            dish.isManuallyAvailable
        );

        await dish.save();
        return dish;
    }

    const inventoryIds = recipe.ingredients.map(
        (ingredient) =>
            ingredient.inventory?._id ||
            ingredient.inventory
    );

    const inventoryItems = await Inventory.find({
        _id: { $in: inventoryIds },
        restaurant: restaurantId,
        isActive: true
    }).select("_id currentStock unit conversion");

    const inventoryMap = new Map(
        inventoryItems.map((item) => [
            String(item._id),
            item
        ])
    );

    const allIngredientsAvailable =
        recipe.ingredients.every((ingredient) => {
            const inventoryId =
                ingredient.inventory?._id ||
                ingredient.inventory;

            const inventory = inventoryMap.get(
                String(inventoryId)
            );

            if (!inventory) return false;

            const conversionQuantity =
                getIngredientConversionQuantity(
                    inventory,
                    ingredient.unit
                );

            if (conversionQuantity === null) {
                return false;
            }

            const currentStock = Number(
                inventory.currentStock
            );

            const requiredQuantity = Number(
                ingredient.quantity
            );

            if (
                !Number.isFinite(currentStock) ||
                currentStock < 0 ||
                !Number.isFinite(requiredQuantity) ||
                requiredQuantity <= 0
            ) {
                return false;
            }

            const availableQuantity =
                currentStock * conversionQuantity;

            return availableQuantity >= requiredQuantity;
        });

    dish.isAvailable =
        Boolean(dish.isManuallyAvailable) &&
        allIngredientsAvailable;

    await dish.save();

    return dish;
};

/**
 * Recalculate dishes using the supplied inventory items.
 */
export const syncDishesForInventory = async (
    inventoryIds,
    restaurantId
) => {
    if (!mongoose.Types.ObjectId.isValid(restaurantId)) {
        return [];
    }

    const ids = Array.isArray(inventoryIds)
        ? inventoryIds
        : [inventoryIds];

    const validIds = [
        ...new Set(
            ids
                .filter((id) =>
                    mongoose.Types.ObjectId.isValid(id)
                )
                .map((id) => String(id))
        )
    ];

    if (!validIds.length) return [];

    const inventoryItems = await Inventory.find({
        _id: { $in: validIds },
        restaurant: restaurantId
    }).select("_id");

    const restaurantInventoryIds =
        inventoryItems.map((item) => item._id);

    if (!restaurantInventoryIds.length) return [];

    const recipes = await Recipe.find({
        restaurant: restaurantId,
        isActive: true,
        "ingredients.inventory": {
            $in: restaurantInventoryIds
        }
    }).select("dish");

    const dishIds = [
        ...new Set(
            recipes.map((recipe) => String(recipe.dish))
        )
    ];

    const results = [];

    for (const dishId of dishIds) {
        const updatedDish = await syncDishAvailability(
            dishId,
            restaurantId
        );

        if (updatedDish) {
            results.push(updatedDish);
        }
    }

    return results;
};

/**
 * Recalculate every active recipe-based dish
 * belonging to one restaurant.
 */
export const syncAllRestaurantDishes = async (
    restaurantId
) => {
    if (!mongoose.Types.ObjectId.isValid(restaurantId)) {
        return [];
    }

    const recipes = await Recipe.find({
        restaurant: restaurantId,
        isActive: true
    }).select("dish");

    const dishIds = [
        ...new Set(
            recipes.map((recipe) => String(recipe.dish))
        )
    ];

    const results = [];

    for (const dishId of dishIds) {
        const updatedDish = await syncDishAvailability(
            dishId,
            restaurantId
        );

        if (updatedDish) {
            results.push(updatedDish);
        }
    }

    return results;
};
