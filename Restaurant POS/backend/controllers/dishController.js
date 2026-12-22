
import asyncHandler from "express-async-handler";
import mongoose from "mongoose";
import Dish from "../models/Dish.js";
import Category from "../models/Category.js";
import { uploadImage, deleteImage } from "../config/cloudinary.js";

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

    const dish = await Dish.create({
        restaurant: restaurantId,
        name,
        category,
        description,
        price: numericPrice,
        gstRate: numericGst,
        costPrice: numericCost,
        isAvailable: isAvailable === undefined
            ? true
            : isAvailable === "true",
        image,
        imagePublicId
    });

    const createdDish = await Dish.findOne({
        _id: dish._id,
        restaurant: restaurantId
    }).populate("category", "name");

    res.status(201).json({
        success: true,
        message: "Dish created successfully",
        dish: createdDish
    });
});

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

    // Internal cost price is visible only to authenticated Managers.
    if (req.user?.role !== "Manager") {
        dishesQuery = dishesQuery.select("-costPrice");
    }

    const dishes = await dishesQuery;

    res.status(200).json({
        success: true,
        count: dishes.length,
        dishes
    });
});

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

    res.status(200).json({
        success: true,
        dish
    });
});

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

            if (!Number.isFinite(number) || number < 0) {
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

        dish.isAvailable =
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

    await dish.save();

    if (oldImagePublicId) {
        await deleteImage(oldImagePublicId);
    }

    const updatedDish = await Dish.findOne({
        _id: dish._id,
        restaurant: restaurantId
    }).populate("category", "name");

    res.status(200).json({
        success: true,
        message: "Dish updated successfully",
        dish: updatedDish
    });
});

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

    const dish = await Dish.findOneAndUpdate(
        {
            _id: req.params.id,
            restaurant: restaurantId
        },
        { isAvailable },
        { new: true, runValidators: true }
    ).populate("category", "name");

    if (!dish) {
        res.status(404);
        throw new Error("Dish not found");
    }

    res.status(200).json({
        success: true,
        message: "Dish availability updated",
        dish
    });
});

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
        await deleteImage(dish.imagePublicId);
    }

    await dish.deleteOne();

    res.status(200).json({
        success: true,
        message: "Dish deleted successfully"
    });
});
