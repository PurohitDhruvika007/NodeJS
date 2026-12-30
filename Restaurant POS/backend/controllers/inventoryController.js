
import mongoose from "mongoose";
import Inventory from "../models/Inventory.js";
import StockTransaction from "../models/StockTransaction.js";

const getRestaurantId = (req) => {
    return (
        req.restaurant?._id ||
        req.restaurant ||
        req.user?.restaurant?._id ||
        req.user?.restaurant
    );
};

const getValidRestaurantId = (req) => {
    const restaurantId = getRestaurantId(req);

    if (!restaurantId || !mongoose.Types.ObjectId.isValid(restaurantId)) {
        throw new Error("Your account is not linked to a valid restaurant.");
    }

    return restaurantId;
};

const handleError = (res, error) => {
    console.error("Inventory Controller Error:", error);

    if (error.code === 11000) {
        return res.status(400).json({
            success: false,
            message: "An inventory item with this SKU already exists."
        });
    }

    return res.status(error.statusCode || 500).json({
        success: false,
        message: error.message || "Internal server error."
    });
};

const validatePositiveNumber = (value, fieldName, allowZero = false) => {
    const number = Number(value);

    if (
        !Number.isFinite(number) ||
        (allowZero ? number < 0 : number <= 0)
    ) {
        const error = new Error(
            `${fieldName} must be a valid ${allowZero ? "non-negative" : "positive"} number.`
        );
        error.statusCode = 400;
        throw error;
    }

    return number;
};

// GET ALL INVENTORY ITEMS
export const getInventoryItems = async (req, res) => {
    try {
        const restaurantId = getValidRestaurantId(req);

        const {
            search = "",
            category = "",
            status = "",
            page = 1,
            limit = 10,
            sortBy = "createdAt",
            order = "desc"
        } = req.query;

        const currentPage = Math.max(1, Number(page) || 1);
        const pageLimit = Math.min(100, Math.max(1, Number(limit) || 10));

        const query = {
            restaurant: restaurantId,
            isActive: true
        };

        if (search.trim()) {
            const escapedSearch = search.trim().replace(
                /[.*+?^${}()|[\]\\]/g,
                "\\$&"
            );

            query.$or = [
                { itemName: { $regex: escapedSearch, $options: "i" } },
                { category: { $regex: escapedSearch, $options: "i" } },
                { sku: { $regex: escapedSearch, $options: "i" } }
            ];
        }

        if (category.trim()) {
            query.category = category.trim();
        }

        if (status === "Low Stock") {
            query.$expr = {
                $and: [
                    { $gt: ["$currentStock", 0] },
                    { $lte: ["$currentStock", "$minimumStock"] }
                ]
            };
        } else if (status === "Out of Stock") {
            query.currentStock = 0;
        } else if (status === "In Stock") {
            query.$expr = {
                $gt: ["$currentStock", "$minimumStock"]
            };
        }

        const allowedSortFields = [
            "itemName",
            "category",
            "currentStock",
            "purchasePrice",
            "createdAt",
            "updatedAt"
        ];

        const safeSortBy = allowedSortFields.includes(sortBy)
            ? sortBy
            : "createdAt";

        const sortOrder = order === "asc" ? 1 : -1;

        const [items, totalItems] = await Promise.all([
            Inventory.find(query)
                .sort({ [safeSortBy]: sortOrder })
                .skip((currentPage - 1) * pageLimit)
                .limit(pageLimit),

            Inventory.countDocuments(query)
        ]);

        return res.status(200).json({
            success: true,
            count: items.length,
            totalItems,
            currentPage,
            totalPages: Math.ceil(totalItems / pageLimit),
            inventory: items
        });
    } catch (error) {
        return handleError(res, error);
    }
};

// GET SINGLE INVENTORY ITEM
export const getInventoryItemById = async (req, res) => {
    try {
        const restaurantId = getValidRestaurantId(req);
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid inventory item ID."
            });
        }

        const item = await Inventory.findOne({
            _id: id,
            restaurant: restaurantId,
            isActive: true
        });

        if (!item) {
            return res.status(404).json({
                success: false,
                message: "Inventory item not found."
            });
        }

        return res.status(200).json({
            success: true,
            inventory: item
        });
    } catch (error) {
        return handleError(res, error);
    }
};

// CREATE INVENTORY ITEM
export const createInventoryItem = async (req, res) => {
    try {
        const restaurantId = getValidRestaurantId(req);

        const {
            itemName,
            category,
            sku,
            unit,
            currentStock,
            minimumStock,
            maximumStock,
            purchasePrice,
            description
        } = req.body;

        if (!itemName?.trim() || !category?.trim()) {
            return res.status(400).json({
                success: false,
                message: "Item name and category are required."
            });
        }

        const validUnits = [
            "kg",
            "g",
            "litre",
            "ml",
            "piece",
            "packet",
            "box",
            "bottle",
            "dozen",
            "other"
        ];

        const selectedUnit = unit || "piece";

        if (!validUnits.includes(selectedUnit)) {
            return res.status(400).json({
                success: false,
                message: "Invalid inventory unit."
            });
        }

        const initialStock = validatePositiveNumber(
            currentStock ?? 0,
            "Current stock",
            true
        );

        const minStock = validatePositiveNumber(
            minimumStock ?? 0,
            "Minimum stock",
            true
        );

        const maxStock =
            maximumStock === "" ||
                maximumStock === null ||
                maximumStock === undefined
                ? null
                : validatePositiveNumber(
                    maximumStock,
                    "Maximum stock",
                    true
                );

        const price = validatePositiveNumber(
            purchasePrice ?? 0,
            "Purchase price",
            true
        );

        if (maxStock !== null && maxStock < minStock) {
            return res.status(400).json({
                success: false,
                message: "Maximum stock cannot be less than minimum stock."
            });
        }

        const cleanSku = sku?.trim()
            ? sku.trim().toUpperCase()
            : null;

        const item = await Inventory.create({
            restaurant: restaurantId,
            itemName: itemName.trim(),
            category: category.trim(),
            sku: cleanSku,
            unit: selectedUnit,
            currentStock: initialStock,
            minimumStock: minStock,
            maximumStock: maxStock,
            purchasePrice: price,
            description: description?.trim() || ""
        });

        if (initialStock > 0) {
            await StockTransaction.create({
                restaurant: restaurantId,
                inventory: item._id,
                transactionType: "Stock In",
                quantity: initialStock,
                previousStock: 0,
                newStock: initialStock,
                reason: "Opening stock",
                performedBy: req.user._id
            });
        }

        return res.status(201).json({
            success: true,
            message: "Inventory item created successfully.",
            inventory: item
        });
    } catch (error) {
        return handleError(res, error);
    }
};

// UPDATE INVENTORY ITEM DETAILS
export const updateInventoryItem = async (req, res) => {
    try {
        const restaurantId = getValidRestaurantId(req);
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid inventory item ID."
            });
        }

        const item = await Inventory.findOne({
            _id: id,
            restaurant: restaurantId,
            isActive: true
        });

        if (!item) {
            return res.status(404).json({
                success: false,
                message: "Inventory item not found."
            });
        }

        const allowedFields = [
            "itemName",
            "category",
            "sku",
            "unit",
            "minimumStock",
            "maximumStock",
            "purchasePrice",
            "description"
        ];

        const validUnits = [
            "kg",
            "g",
            "litre",
            "ml",
            "piece",
            "packet",
            "box",
            "bottle",
            "dozen",
            "other"
        ];

        for (const field of allowedFields) {
            if (req.body[field] === undefined) continue;

            const value = req.body[field];

            if (field === "itemName" || field === "category") {
                if (!String(value).trim()) {
                    return res.status(400).json({
                        success: false,
                        message: `${field} cannot be empty.`
                    });
                }

                item[field] = String(value).trim();
            } else if (field === "sku") {
                item.sku = value?.trim()
                    ? value.trim().toUpperCase()
                    : null;
            } else if (field === "unit") {
                if (!validUnits.includes(value)) {
                    return res.status(400).json({
                        success: false,
                        message: "Invalid inventory unit."
                    });
                }

                item.unit = value;
            } else if (field === "minimumStock" || field === "maximumStock") {
                item[field] =
                    value === "" || value === null
                        ? field === "maximumStock" ? null : 0
                        : validatePositiveNumber(value, field, true);
            } else if (field === "purchasePrice") {
                item.purchasePrice = validatePositiveNumber(
                    value,
                    "Purchase price",
                    true
                );
            } else if (field === "description") {
                item.description = String(value).trim();
            }
        }

        if (
            item.maximumStock !== null &&
            item.maximumStock < item.minimumStock
        ) {
            return res.status(400).json({
                success: false,
                message: "Maximum stock cannot be less than minimum stock."
            });
        }

        await item.save();

        return res.status(200).json({
            success: true,
            message: "Inventory item updated successfully.",
            inventory: item
        });
    } catch (error) {
        return handleError(res, error);
    }
};

// DELETE INVENTORY ITEM (SOFT DELETE)
export const deleteInventoryItem = async (req, res) => {
    try {
        const restaurantId = getValidRestaurantId(req);
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid inventory item ID."
            });
        }

        const item = await Inventory.findOneAndUpdate(
            {
                _id: id,
                restaurant: restaurantId,
                isActive: true
            },
            {
                $set: { isActive: false }
            },
            { new: true }
        );

        if (!item) {
            return res.status(404).json({
                success: false,
                message: "Inventory item not found."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Inventory item deactivated successfully."
        });
    } catch (error) {
        return handleError(res, error);
    }
};

// STOCK IN / STOCK OUT / WASTAGE / ADJUSTMENT
export const manageStock = async (req, res) => {
    let session;

    try {
        const restaurantId = getValidRestaurantId(req);
        const userId = req.user?._id;

        if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(401).json({
                success: false,
                message: "Authenticated user not found."
            });
        }

        const { id } = req.params;
        const {
            transactionType,
            quantity,
            reason,
            reference
        } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid inventory item ID."
            });
        }

        const allowedTypes = [
            "Stock In",
            "Stock Out",
            "Adjustment",
            "Wastage"
        ];

        if (!allowedTypes.includes(transactionType)) {
            return res.status(400).json({
                success: false,
                message: "Invalid stock transaction type."
            });
        }

        const enteredQuantity = validatePositiveNumber(
            quantity,
            "Quantity",
            transactionType === "Adjustment"
        );

        if (transactionType !== "Adjustment" && enteredQuantity <= 0) {
            return res.status(400).json({
                success: false,
                message: "Quantity must be greater than zero."
            });
        }

        session = await mongoose.startSession();

        let updatedItem = null;
        let transaction = null;

        await session.withTransaction(async () => {
            const item = await Inventory.findOne({
                _id: id,
                restaurant: restaurantId,
                isActive: true
            }).session(session);

            if (!item) {
                const error = new Error("Inventory item not found.");
                error.statusCode = 404;
                throw error;
            }

            const previousStock = item.currentStock;
            let newStock = previousStock;
            let actualQuantity = enteredQuantity;

            if (transactionType === "Stock In") {
                newStock = previousStock + enteredQuantity;
            }

            if (
                transactionType === "Stock Out" ||
                transactionType === "Wastage"
            ) {
                if (enteredQuantity > previousStock) {
                    const error = new Error(
                        "Insufficient stock available."
                    );
                    error.statusCode = 400;
                    throw error;
                }

                newStock = previousStock - enteredQuantity;
            }

            if (transactionType === "Adjustment") {
                newStock = enteredQuantity;
                actualQuantity = Math.abs(
                    newStock - previousStock
                );
            }

            if (
                item.maximumStock !== null &&
                newStock > item.maximumStock
            ) {
                const error = new Error(
                    "Updated stock cannot exceed maximum stock limit."
                );
                error.statusCode = 400;
                throw error;
            }

            const updated = await Inventory.findOneAndUpdate(
                {
                    _id: id,
                    restaurant: restaurantId,
                    currentStock: previousStock,
                    isActive: true
                },
                {
                    $set: { currentStock: newStock }
                },
                {
                    new: true,
                    session,
                    runValidators: true
                }
            );

            if (!updated) {
                const error = new Error(
                    "Stock changed during this operation. Please try again."
                );
                error.statusCode = 409;
                throw error;
            }

            if (actualQuantity > 0) {
                const createdTransactions =
                    await StockTransaction.create(
                        [
                            {
                                restaurant: restaurantId,
                                inventory: item._id,
                                transactionType,
                                quantity: actualQuantity,
                                previousStock,
                                newStock,
                                reason: reason?.trim() || "",
                                reference: reference?.trim() || "",
                                performedBy: userId
                            }
                        ],
                        { session }
                    );

                transaction = createdTransactions[0];
            }

            updatedItem = updated;
        });

        return res.status(200).json({
            success: true,
            message: "Stock updated successfully.",
            inventory: updatedItem,
            transaction
        });
    } catch (error) {
        return handleError(res, error);
    } finally {
        if (session) {
            await session.endSession();
        }
    }
};

// GET STOCK TRANSACTION HISTORY
export const getStockHistory = async (req, res) => {
    try {
        const restaurantId = getValidRestaurantId(req);

        const {
            inventoryId,
            transactionType,
            startDate,
            endDate,
            page = 1,
            limit = 20
        } = req.query;

        const currentPage = Math.max(1, Number(page) || 1);
        const pageLimit = Math.min(100, Math.max(1, Number(limit) || 20));

        const query = {
            restaurant: restaurantId
        };

        if (inventoryId) {
            if (!mongoose.Types.ObjectId.isValid(inventoryId)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid inventory item ID."
                });
            }

            query.inventory = inventoryId;
        }

        if (transactionType) {
            const allowedTypes = [
                "Stock In",
                "Stock Out",
                "Adjustment",
                "Wastage"
            ];

            if (!allowedTypes.includes(transactionType)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid transaction type."
                });
            }

            query.transactionType = transactionType;
        }

        if (startDate || endDate) {
            query.transactionDate = {};

            if (startDate) {
                const start = new Date(startDate);

                if (Number.isNaN(start.getTime())) {
                    return res.status(400).json({
                        success: false,
                        message: "Invalid start date."
                    });
                }

                query.transactionDate.$gte = start;
            }

            if (endDate) {
                const end = new Date(endDate);

                if (Number.isNaN(end.getTime())) {
                    return res.status(400).json({
                        success: false,
                        message: "Invalid end date."
                    });
                }

                end.setHours(23, 59, 59, 999);
                query.transactionDate.$lte = end;
            }
        }

        const [transactions, totalTransactions] = await Promise.all([
            StockTransaction.find(query)
                .populate("inventory", "itemName category unit sku")
                .populate("performedBy", "name username")
                .sort({ transactionDate: -1 })
                .skip((currentPage - 1) * pageLimit)
                .limit(pageLimit),

            StockTransaction.countDocuments(query)
        ]);

        return res.status(200).json({
            success: true,
            count: transactions.length,
            totalTransactions,
            currentPage,
            totalPages: Math.ceil(totalTransactions / pageLimit),
            transactions
        });
    } catch (error) {
        return handleError(res, error);
    }
};

// GET INVENTORY CATEGORIES
export const getInventoryCategories = async (req, res) => {
    try {
        const restaurantId = getValidRestaurantId(req);

        const categories = await Inventory.distinct("category", {
            restaurant: restaurantId,
            isActive: true
        });

        return res.status(200).json({
            success: true,
            count: categories.length,
            categories: categories.sort((a, b) =>
                a.localeCompare(b)
            )
        });
    } catch (error) {
        return handleError(res, error);
    }
};
