import asyncHandler from "express-async-handler";

import Category from "../models/Category.js";
import Dish from "../models/Dish.js";

const getRestaurantId = (req) =>
    req.user?.restaurant?._id || req.user?.restaurant || null;

const escapeRegex = (value) =>
    value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const requireRestaurant = (req) => {
    const restaurantId = getRestaurantId(req);

    if (!restaurantId) {
        const error = new Error(
            "Your account is not linked to a restaurant."
        );
        error.statusCode = 400;
        throw error;
    }

    return restaurantId;
};

// Create Category - Manager only
export const createCategory = asyncHandler(async (req, res) => {
    const restaurantId = requireRestaurant(req);

    const { name, description } = req.body;

    if (!name || typeof name !== "string" || !name.trim()) {
        res.status(400);
        throw new Error("Category name is required.");
    }

    const trimmedName = name.trim();

    const existingCategory = await Category.findOne({
        restaurant: restaurantId,
        name: {
            $regex: `^${escapeRegex(trimmedName)}$`,
            $options: "i"
        }
    });

    if (existingCategory) {
        res.status(409);
        throw new Error("Category already exists.");
    }

    const category = await Category.create({
        restaurant: restaurantId,
        name: trimmedName,
        description:
            typeof description === "string"
                ? description.trim()
                : ""
    });

    res.status(201).json({
        success: true,
        message: "Category created successfully.",
        category
    });
});

// Get Categories
export const getCategories = asyncHandler(async (req, res) => {
    const restaurantId = requireRestaurant(req);

    const filter = {
        restaurant: restaurantId
    };

    if (req.user.role === "Employee") {
        filter.isActive = true;
    }

    const categories = await Category.find(filter)
        .sort({ name: 1 })
        .lean();

    res.status(200).json({
        success: true,
        count: categories.length,
        categories
    });
});

// Get Single Category - Manager only
export const getCategoryById = asyncHandler(async (req, res) => {
    const restaurantId = requireRestaurant(req);

    const category = await Category.findOne({
        _id: req.params.id,
        restaurant: restaurantId
    });

    if (!category) {
        res.status(404);
        throw new Error("Category not found.");
    }

    res.status(200).json({
        success: true,
        category
    });
});

// Update Category - Manager only
export const updateCategory = asyncHandler(async (req, res) => {
    const restaurantId = requireRestaurant(req);

    const { name, description, isActive } = req.body;

    const category = await Category.findOne({
        _id: req.params.id,
        restaurant: restaurantId
    });

    if (!category) {
        res.status(404);
        throw new Error("Category not found.");
    }

    if (name !== undefined) {
        if (typeof name !== "string" || !name.trim()) {
            res.status(400);
            throw new Error("Category name cannot be empty.");
        }

        const trimmedName = name.trim();

        const duplicate = await Category.findOne({
            restaurant: restaurantId,
            name: {
                $regex: `^${escapeRegex(trimmedName)}$`,
                $options: "i"
            },
            _id: { $ne: category._id }
        });

        if (duplicate) {
            res.status(409);
            throw new Error("Category name already exists.");
        }

        category.name = trimmedName;
    }

    if (description !== undefined) {
        if (typeof description !== "string") {
            res.status(400);
            throw new Error("Invalid category description.");
        }

        category.description = description.trim();
    }

    if (isActive !== undefined) {
        if (typeof isActive !== "boolean") {
            res.status(400);
            throw new Error("isActive must be true or false.");
        }

        category.isActive = isActive;
    }

    await category.save();

    res.status(200).json({
        success: true,
        message: "Category updated successfully.",
        category
    });
});

// Delete Category - Manager only
export const deleteCategory = asyncHandler(async (req, res) => {
    const restaurantId = requireRestaurant(req);

    const category = await Category.findOne({
        _id: req.params.id,
        restaurant: restaurantId
    });

    if (!category) {
        res.status(404);
        throw new Error("Category not found.");
    }

    const dishes = await Dish.countDocuments({
        category: category._id
    });

    if (dishes > 0) {
        res.status(400);
        throw new Error(
            "Cannot delete a category containing dishes. Deactivate it instead."
        );
    }

    await category.deleteOne();

    res.status(200).json({
        success: true,
        message: "Category deleted successfully."
    });
});