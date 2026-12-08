
import asyncHandler from "express-async-handler";
import Category from "../models/Category.js";
import Dish from "../models/Dish.js";

// Create Category
export const createCategory = asyncHandler(async (req, res) => {
    const { name, description } = req.body;

    if (!name || !name.trim()) {
        res.status(400);
        throw new Error("Category name is required");
    }

    const existingCategory = await Category.findOne({
        name: name.trim()
    });

    if (existingCategory) {
        res.status(409);
        throw new Error("Category already exists");
    }

    const category = await Category.create({
        name: name.trim(),
        description
    });

    res.status(201).json({
        success: true,
        message: "Category created successfully",
        category
    });
});

// Get All Categories
export const getCategories = asyncHandler(async (req, res) => {
    const categories = await Category.find().sort({ name: 1 });

    res.status(200).json({
        success: true,
        count: categories.length,
        categories
    });
});

// Get Single Category
export const getCategoryById = asyncHandler(async (req, res) => {
    const category = await Category.findById(req.params.id);

    if (!category) {
        res.status(404);
        throw new Error("Category not found");
    }

    res.status(200).json({
        success: true,
        category
    });
});

// Update Category
export const updateCategory = asyncHandler(async (req, res) => {
    const { name, description, isActive } = req.body;

    const category = await Category.findById(req.params.id);

    if (!category) {
        res.status(404);
        throw new Error("Category not found");
    }

    if (name !== undefined) {
        const trimmedName = name.trim();

        const duplicate = await Category.findOne({
            name: trimmedName,
            _id: { $ne: category._id }
        });

        if (duplicate) {
            res.status(409);
            throw new Error("Category name already exists");
        }

        category.name = trimmedName;
    }

    if (description !== undefined) category.description = description;
    if (isActive !== undefined) category.isActive = isActive;

    await category.save();

    res.status(200).json({
        success: true,
        message: "Category updated successfully",
        category
    });
});

// Delete Category
export const deleteCategory = asyncHandler(async (req, res) => {
    const category = await Category.findById(req.params.id);

    if (!category) {
        res.status(404);
        throw new Error("Category not found");
    }

    const dishes = await Dish.countDocuments({
        category: category._id
    });

    if (dishes > 0) {
        res.status(400);
        throw new Error("Cannot delete category containing dishes. Deactivate it instead.");
    }

    await category.deleteOne();

    res.status(200).json({
        success: true,
        message: "Category deleted successfully"
    });
});
