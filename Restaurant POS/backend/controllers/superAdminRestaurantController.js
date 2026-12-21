
import asyncHandler from "express-async-handler";
import mongoose from "mongoose";

import Restaurant from "../models/Restaurant.js";
import Subscription from "../models/Subscription.js";

const getPagination = (query) => {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 10));

    return {
        page,
        limit,
        skip: (page - 1) * limit
    };
};

// @desc Get all restaurants
// @route GET /api/super-admin/restaurants
// @access Super Admin
export const getAllRestaurants = asyncHandler(async (req, res) => {
    const { page, limit, skip } = getPagination(req.query);

    const search = String(req.query.search || "").trim();
    const status = String(req.query.status || "").trim();

    const filter = {};

    if (search) {
        filter.$or = [
            { restaurantName: { $regex: search, $options: "i" } },
            { ownerName: { $regex: search, $options: "i" } },
            { email: { $regex: search, $options: "i" } },
            { phone: { $regex: search, $options: "i" } }
        ];
    }

    if (status && ["Pending", "Active", "Suspended", "Inactive"].includes(status)) {
        filter.status = status;
    }

    const [restaurants, total] = await Promise.all([
        Restaurant.find(filter)
            .populate("currentSubscription")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean(),

        Restaurant.countDocuments(filter)
    ]);

    res.status(200).json({
        success: true,
        restaurants,
        pagination: {
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit)
        }
    });
});

// @desc Get restaurant details
// @route GET /api/super-admin/restaurants/:id
// @access Super Admin
export const getRestaurantById = asyncHandler(async (req, res) => {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400);
        throw new Error("Invalid restaurant ID.");
    }

    const restaurant = await Restaurant.findById(id)
        .populate({
            path: "currentSubscription",
            populate: {
                path: "plan"
            }
        })
        .populate("createdBy", "name email");

    if (!restaurant) {
        res.status(404);
        throw new Error("Restaurant not found.");
    }

    const subscriptions = await Subscription.find({
        restaurant: restaurant._id
    })
        .populate("plan", "name durationMonths price")
        .sort({ createdAt: -1 })
        .lean();

    res.status(200).json({
        success: true,
        restaurant,
        subscriptions
    });
});

// @desc Create restaurant
// @route POST /api/super-admin/restaurants
// @access Super Admin
export const createRestaurant = asyncHandler(async (req, res) => {
    const {
        restaurantName,
        ownerName,
        email,
        phone,
        address,
        city,
        state,
        country,
        pincode,
        logo
    } = req.body;

    const normalizedEmail = email.trim().toLowerCase();

    const existingRestaurant = await Restaurant.findOne({
        email: normalizedEmail
    });

    if (existingRestaurant) {
        res.status(409);
        throw new Error("A restaurant with this email already exists.");
    }

    const restaurant = await Restaurant.create({
        restaurantName,
        ownerName,
        email: normalizedEmail,
        phone,
        address,
        city,
        state,
        country,
        pincode,
        logo,
        status: "Pending",
        isActive: true,
        createdBy: req.superAdmin._id
    });

    res.status(201).json({
        success: true,
        message: "Restaurant created successfully.",
        restaurant
    });
});

// @desc Update restaurant details
// @route PUT /api/super-admin/restaurants/:id
// @access Super Admin
export const updateRestaurant = asyncHandler(async (req, res) => {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400);
        throw new Error("Invalid restaurant ID.");
    }

    const restaurant = await Restaurant.findById(id);

    if (!restaurant) {
        res.status(404);
        throw new Error("Restaurant not found.");
    }

    const allowedFields = [
        "restaurantName",
        "ownerName",
        "email",
        "phone",
        "address",
        "city",
        "state",
        "country",
        "pincode",
        "logo"
    ];

    for (const field of allowedFields) {
        if (req.body[field] !== undefined) {
            restaurant[field] =
                field === "email"
                    ? String(req.body[field]).trim().toLowerCase()
                    : req.body[field];
        }
    }

    const duplicateEmail = await Restaurant.findOne({
        email: restaurant.email,
        _id: { $ne: restaurant._id }
    });

    if (duplicateEmail) {
        res.status(409);
        throw new Error("Another restaurant already uses this email.");
    }

    await restaurant.save();

    res.status(200).json({
        success: true,
        message: "Restaurant updated successfully.",
        restaurant
    });
});

// @desc Activate restaurant
// @route PATCH /api/super-admin/restaurants/:id/activate
// @access Super Admin
export const activateRestaurant = asyncHandler(async (req, res) => {
    const restaurant = await Restaurant.findById(req.params.id);

    if (!restaurant) {
        res.status(404);
        throw new Error("Restaurant not found.");
    }

    restaurant.status = "Active";
    restaurant.isActive = true;

    await restaurant.save();

    res.status(200).json({
        success: true,
        message: "Restaurant activated successfully.",
        restaurant
    });
});

// @desc Suspend restaurant
// @route PATCH /api/super-admin/restaurants/:id/suspend
// @access Super Admin
export const suspendRestaurant = asyncHandler(async (req, res) => {
    const restaurant = await Restaurant.findById(req.params.id);

    if (!restaurant) {
        res.status(404);
        throw new Error("Restaurant not found.");
    }

    restaurant.status = "Suspended";
    restaurant.isActive = false;

    await restaurant.save();

    res.status(200).json({
        success: true,
        message: "Restaurant suspended successfully.",
        restaurant
    });
});

// @desc Delete restaurant
// @route DELETE /api/super-admin/restaurants/:id
// @access Super Admin
export const deleteRestaurant = asyncHandler(async (req, res) => {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400);
        throw new Error("Invalid restaurant ID.");
    }

    const restaurant = await Restaurant.findById(id);

    if (!restaurant) {
        res.status(404);
        throw new Error("Restaurant not found.");
    }

    await restaurant.deleteOne();

    res.status(200).json({
        success: true,
        message: "Restaurant deleted successfully."
    });
});
