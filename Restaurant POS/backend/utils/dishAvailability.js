
import Dish from "../models/Dish.js";
import Recipe from "../models/Recipe.js";
import Inventory from "../models/Inventory.js";

/**
 * Get how many recipe units are available
 * in one inventory stock unit.
 *
 * Example:
 * Inventory: 1 kg
 * Recipe unit: g
 * Conversion quantity: 1000
 */
const getConversionQuantity = (inventoryItem) => {
    if (!inventoryItem?.conversion?.enabled) {
        return 1;
    }

    const quantity = Number(
        inventoryItem.conversion.quantity || 1
    );

    return quantity > 0 ? quantity : 1;
};

/**
 * Recalculate availability of one dish.
 */
export const syncDishAvailability = async (dishId, restaurantId) => {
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

    // No active recipe: respect Manager's manual setting.
    if (!recipe || !recipe.ingredients?.length) {
        dish.isAvailable = dish.isManuallyAvailable;
        await dish.save();
        return dish;
    }

    const inventoryIds = recipe.ingredients.map(
        (ingredient) => ingredient.inventory
    );

    const inventoryItems = await Inventory.find({
        _id: { $in: inventoryIds },
        restaurant: restaurantId,
        isActive: true
    }).select("_id currentStock unit conversion");

    const inventoryMap = new Map(
        inventoryItems.map((item) => [
            String(item._id),
            {
                currentStock: Number(item.currentStock || 0),
                conversionQuantity: getConversionQuantity(item)
            }
        ])
    );

    const allIngredientsAvailable = recipe.ingredients.every(
        (ingredient) => {
            const inventory = inventoryMap.get(
                String(ingredient.inventory)
            );

            if (!inventory) return false;

            const availableRecipeQuantity =
                inventory.currentStock *
                inventory.conversionQuantity;

            const requiredRecipeQuantity = Number(
                ingredient.quantity || 0
            );

            return (
                requiredRecipeQuantity > 0 &&
                availableRecipeQuantity >= requiredRecipeQuantity
            );
        }
    );

    dish.isAvailable =
        dish.isManuallyAvailable && allIngredientsAvailable;

    await dish.save();

    return dish;
};

/**
 * Recalculate dishes affected by one or multiple inventory items.
 */
export const syncDishesForInventory = async (
    inventoryIds,
    restaurantId
) => {
    const ids = Array.isArray(inventoryIds)
        ? inventoryIds
        : [inventoryIds];

    const validIds = [
        ...new Set(
            ids
                .filter(Boolean)
                .map((id) => String(id))
        )
    ];

    if (!validIds.length) return [];

    const recipes = await Recipe.find({
        restaurant: restaurantId,
        isActive: true,
        "ingredients.inventory": { $in: validIds }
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
 * Recalculate every active recipe-based dish in one restaurant.
 */
export const syncAllRestaurantDishes = async (restaurantId) => {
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
