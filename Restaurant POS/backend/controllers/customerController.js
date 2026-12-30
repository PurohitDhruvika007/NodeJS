import asyncHandler from "express-async-handler";
import mongoose from "mongoose";

import Customer from "../models/Customer.js";
import Order from "../models/Order.js";

// --------------------------------------------------
// RESTAURANT HELPER
// --------------------------------------------------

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

// --------------------------------------------------
// VALIDATION HELPERS
// --------------------------------------------------

const validatePhone = (phone) => {
    return /^[0-9]{10}$/.test(String(phone || "").trim());
};

const handleDuplicatePhone = (error, res) => {
    if (error.code === 11000) {
        return res.status(409).json({
            success: false,
            message: "A customer with this phone number already exists."
        });
    }

    throw error;
};

// --------------------------------------------------
// GET CUSTOMERS
// --------------------------------------------------

export const getCustomers = asyncHandler(async (req, res) => {
    const restaurantId = getRestaurantId(req);

    const {
        search = "",
        source,
        isActive,
        sortBy = "createdAt",
        sortOrder = "desc",
        page = 1,
        limit = 10
    } = req.query;

    const currentPage = Math.max(1, Number(page) || 1);
    const perPage = Math.min(
        100,
        Math.max(1, Number(limit) || 10)
    );

    const filter = {
        restaurant: restaurantId
    };

    if (search.trim()) {
        const searchValue = search.trim();

        filter.$or = [
            {
                customerName: {
                    $regex: searchValue,
                    $options: "i"
                }
            },
            {
                customerPhone: {
                    $regex: searchValue,
                    $options: "i"
                }
            },
            {
                email: {
                    $regex: searchValue,
                    $options: "i"
                }
            },
            {
                city: {
                    $regex: searchValue,
                    $options: "i"
                }
            }
        ];
    }

    if (
        source &&
        ["POS", "Public Ordering", "Imported", "Other"].includes(source)
    ) {
        filter.source = source;
    }

    if (isActive !== undefined) {
        if (isActive === "true") {
            filter.isActive = true;
        } else if (isActive === "false") {
            filter.isActive = false;
        }
    }

    const allowedSortFields = [
        "customerName",
        "totalOrders",
        "completedOrders",
        "cancelledOrders",
        "totalSpent",
        "lastOrderAt",
        "createdAt"
    ];

    const selectedSortField = allowedSortFields.includes(sortBy)
        ? sortBy
        : "createdAt";

    const sortDirection = sortOrder === "asc" ? 1 : -1;

    const [customers, totalCustomers] = await Promise.all([
        Customer.find(filter)
            .sort({
                [selectedSortField]: sortDirection,
                _id: -1
            })
            .skip((currentPage - 1) * perPage)
            .limit(perPage)
            .lean(),

        Customer.countDocuments(filter)
    ]);

    return res.status(200).json({
        success: true,
        count: customers.length,
        totalCustomers,
        currentPage,
        totalPages: Math.ceil(totalCustomers / perPage),
        customers
    });
});

// --------------------------------------------------
// GET CUSTOMER STATISTICS
// --------------------------------------------------

export const getCustomerStats = asyncHandler(async (req, res) => {
    const restaurantId = getRestaurantId(req);

    const [
        totalCustomers,
        activeCustomers,
        inactiveCustomers,
        customerStats,
        sourceStats
    ] = await Promise.all([
        Customer.countDocuments({
            restaurant: restaurantId
        }),

        Customer.countDocuments({
            restaurant: restaurantId,
            isActive: true
        }),

        Customer.countDocuments({
            restaurant: restaurantId,
            isActive: false
        }),

        Customer.aggregate([
            {
                $match: {
                    restaurant: new mongoose.Types.ObjectId(
                        restaurantId
                    )
                }
            },
            {
                $group: {
                    _id: null,
                    totalOrders: {
                        $sum: "$totalOrders"
                    },
                    completedOrders: {
                        $sum: "$completedOrders"
                    },
                    cancelledOrders: {
                        $sum: "$cancelledOrders"
                    },
                    totalSpent: {
                        $sum: "$totalSpent"
                    },
                    averageSpent: {
                        $avg: "$totalSpent"
                    }
                }
            }
        ]),

        Customer.aggregate([
            {
                $match: {
                    restaurant: new mongoose.Types.ObjectId(
                        restaurantId
                    )
                }
            },
            {
                $group: {
                    _id: "$source",
                    count: {
                        $sum: 1
                    }
                }
            }
        ])
    ]);

    const stats = customerStats[0] || {
        totalOrders: 0,
        completedOrders: 0,
        cancelledOrders: 0,
        totalSpent: 0,
        averageSpent: 0
    };

    return res.status(200).json({
        success: true,
        stats: {
            totalCustomers,
            activeCustomers,
            inactiveCustomers,
            totalOrders: stats.totalOrders,
            completedOrders: stats.completedOrders,
            cancelledOrders: stats.cancelledOrders,
            totalSpent: Number(stats.totalSpent.toFixed(2)),
            averageSpent: Number(stats.averageSpent.toFixed(2))
        },
        sourceStats
    });
});

// --------------------------------------------------
// GET SINGLE CUSTOMER
// --------------------------------------------------

export const getCustomerById = asyncHandler(async (req, res) => {
    const restaurantId = getRestaurantId(req);

    const customer = await Customer.findOne({
        _id: req.params.id,
        restaurant: restaurantId
    }).lean();

    if (!customer) {
        return res.status(404).json({
            success: false,
            message: "Customer not found."
        });
    }

    return res.status(200).json({
        success: true,
        customer
    });
});

// --------------------------------------------------
// GET CUSTOMER ORDER HISTORY
// --------------------------------------------------

export const getCustomerOrderHistory = asyncHandler(
    async (req, res) => {
        const restaurantId = getRestaurantId(req);

        const customer = await Customer.findOne({
            _id: req.params.id,
            restaurant: restaurantId
        }).select("_id customerName customerPhone");

        if (!customer) {
            return res.status(404).json({
                success: false,
                message: "Customer not found."
            });
        }

        const {
            page = 1,
            limit = 10
        } = req.query;

        const currentPage = Math.max(1, Number(page) || 1);
        const perPage = Math.min(
            100,
            Math.max(1, Number(limit) || 10)
        );

        const orderFilter = {
            restaurant: restaurantId,
            customerPhone: customer.customerPhone
        };

        const [orders, totalOrders] = await Promise.all([
            Order.find(orderFilter)
                .populate("items.dish", "name image")
                .populate("employee", "name")
                .populate("table", "tableNumber name")
                .sort({ createdAt: -1 })
                .skip((currentPage - 1) * perPage)
                .limit(perPage)
                .lean(),

            Order.countDocuments(orderFilter)
        ]);

        return res.status(200).json({
            success: true,
            customer: {
                _id: customer._id,
                customerName: customer.customerName,
                customerPhone: customer.customerPhone
            },
            count: orders.length,
            totalOrders,
            currentPage,
            totalPages: Math.ceil(totalOrders / perPage),
            orders
        });
    }
);

// --------------------------------------------------
// CREATE CUSTOMER
// --------------------------------------------------

export const createCustomer = asyncHandler(async (req, res) => {
    const restaurantId = getRestaurantId(req);

    const {
        customerName,
        customerPhone,
        email = "",
        address = "",
        city = "",
        notes = "",
        tags = [],
        source = "Other"
    } = req.body;

    if (
        !customerName ||
        typeof customerName !== "string" ||
        customerName.trim().length < 2 ||
        customerName.trim().length > 100
    ) {
        return res.status(400).json({
            success: false,
            message: "Enter a valid customer name."
        });
    }

    if (!validatePhone(customerPhone)) {
        return res.status(400).json({
            success: false,
            message: "Enter a valid 10-digit customer phone number."
        });
    }

    if (
        email &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ) {
        return res.status(400).json({
            success: false,
            message: "Enter a valid email address."
        });
    }

    if (
        !["POS", "Public Ordering", "Imported", "Other"].includes(source)
    ) {
        return res.status(400).json({
            success: false,
            message: "Invalid customer source."
        });
    }

    if (!Array.isArray(tags)) {
        return res.status(400).json({
            success: false,
            message: "Customer tags must be an array."
        });
    }

    const existingCustomer = await Customer.findOne({
        restaurant: restaurantId,
        customerPhone: String(customerPhone).trim()
    });

    if (existingCustomer) {
        return res.status(409).json({
            success: false,
            message: "A customer with this phone number already exists."
        });
    }

    try {
        const customer = await Customer.create({
            restaurant: restaurantId,
            customerName: customerName.trim(),
            customerPhone: String(customerPhone).trim(),
            email: email.trim(),
            address: address.trim(),
            city: city.trim(),
            notes: notes.trim(),
            tags: tags.map((tag) => String(tag).trim()).filter(Boolean),
            source,
            isActive: true
        });

        return res.status(201).json({
            success: true,
            message: "Customer created successfully.",
            customer
        });
    } catch (error) {
        return handleDuplicatePhone(error, res);
    }
});

// --------------------------------------------------
// UPDATE CUSTOMER
// --------------------------------------------------

export const updateCustomer = asyncHandler(async (req, res) => {
    const restaurantId = getRestaurantId(req);

    const customer = await Customer.findOne({
        _id: req.params.id,
        restaurant: restaurantId
    });

    if (!customer) {
        return res.status(404).json({
            success: false,
            message: "Customer not found."
        });
    }

    const {
        customerName,
        customerPhone,
        email,
        address,
        city,
        notes,
        tags,
        isActive
    } = req.body;

    if (customerName !== undefined) {
        if (
            typeof customerName !== "string" ||
            customerName.trim().length < 2 ||
            customerName.trim().length > 100
        ) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid customer name."
            });
        }

        customer.customerName = customerName.trim();
    }

    if (customerPhone !== undefined) {
        if (!validatePhone(customerPhone)) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid 10-digit customer phone number."
            });
        }

        const normalizedPhone = String(customerPhone).trim();

        const existingCustomer = await Customer.findOne({
            restaurant: restaurantId,
            customerPhone: normalizedPhone,
            _id: { $ne: customer._id }
        });

        if (existingCustomer) {
            return res.status(409).json({
                success: false,
                message: "Another customer with this phone number already exists."
            });
        }

        customer.customerPhone = normalizedPhone;
    }

    if (email !== undefined) {
        if (
            email &&
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
        ) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid email address."
            });
        }

        customer.email = email.trim();
    }

    if (address !== undefined) {
        customer.address = String(address).trim();
    }

    if (city !== undefined) {
        customer.city = String(city).trim();
    }

    if (notes !== undefined) {
        customer.notes = String(notes).trim();
    }

    if (tags !== undefined) {
        if (!Array.isArray(tags)) {
            return res.status(400).json({
                success: false,
                message: "Customer tags must be an array."
            });
        }

        customer.tags = tags
            .map((tag) => String(tag).trim())
            .filter(Boolean);
    }

    if (isActive !== undefined) {
        if (typeof isActive !== "boolean") {
            return res.status(400).json({
                success: false,
                message: "Invalid customer active status."
            });
        }

        customer.isActive = isActive;
    }

    try {
        await customer.save();

        return res.status(200).json({
            success: true,
            message: "Customer updated successfully.",
            customer
        });
    } catch (error) {
        return handleDuplicatePhone(error, res);
    }
});

// --------------------------------------------------
// DELETE CUSTOMER
// --------------------------------------------------

export const deleteCustomer = asyncHandler(async (req, res) => {
    const restaurantId = getRestaurantId(req);

    const customer = await Customer.findOne({
        _id: req.params.id,
        restaurant: restaurantId
    });

    if (!customer) {
        return res.status(404).json({
            success: false,
            message: "Customer not found."
        });
    }

    await customer.deleteOne();

    return res.status(200).json({
        success: true,
        message: "Customer deleted successfully."
    });
});