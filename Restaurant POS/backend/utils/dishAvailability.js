
import mongoose from "mongoose";
import Dish from "../models/Dish.js";
import Recipe from "../models/Recipe.js";
import Inventory from "../models/Inventory.js";

import {
    getIngredientConversionFactor
} from "./unitConversion.js";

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
                getIngredientConversionFactor(
                    inventory,
                    ingredient.unit
                );

            if (
                !Number.isFinite(conversionQuantity) ||
                conversionQuantity <= 0
            ) {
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

            // Convert stock quantity to recipe units.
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
