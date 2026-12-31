
import mongoose from "mongoose";
import Purchase from "../models/Purchase.js";
import Supplier from "../models/Supplier.js";
import Inventory from "../models/Inventory.js";
import StockTransaction from "../models/StockTransaction.js";
import Recipe from "../models/Recipe.js";
import Dish from "../models/Dish.js";
import Notification from "../models/Notification.js";
import User from "../models/User.js";

const getRestaurantId = (req) => (
    req.restaurant?._id ||
    req.restaurant ||
    req.user?.restaurant?._id ||
    req.user?.restaurant
);

const getValidRestaurantId = (req) => {
    const id = getRestaurantId(req);

    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
        const error = new Error(
            "Your account is not linked to a valid restaurant."
        );
        error.statusCode = 400;
        throw error;
    }

    return id;
};

const handleError = (res, error) => {
    console.error("Purchase Controller Error:", error);

    if (error.code === 11000) {
        return res.status(409).json({
            success: false,
            message: "Duplicate purchase number."
        });
    }

    return res.status(error.statusCode || 500).json({
        success: false,
        message: error.message || "Internal server error."
    });
};

const numberValue = (value, field, allowZero = true) => {
    const number = Number(value);

    if (
        !Number.isFinite(number) ||
        (allowZero ? number < 0 : number <= 0)
    ) {
        const error = new Error(
            `${field} must be a valid ${allowZero ? "non-negative" : "positive"} number.`
        );
        error.statusCode = 400;
        throw error;
    }

    return number;
};

const roundMoney = (value) =>
    Math.round((value + Number.EPSILON) * 100) / 100;

const generatePurchaseNumber = () => (
    `PUR-${Date.now()}-${Math.floor(Math.random() * 10000)}`
);

const calculatePaymentStatus = (paid, total) => {
    if (paid >= total) return "Paid";
    if (paid > 0) return "Partially Paid";
    return "Unpaid";
};

// CHECK AND SYNC DISH AVAILABILITY
const syncDishAvailability = async (restaurantId, inventoryIds) => {
    try {
        const validIds = [
            ...new Set(inventoryIds.map((id) => String(id)))
        ];

        if (!validIds.length) return;

        const recipes = await Recipe.find({
            restaurant: restaurantId,
            isActive: true,
            "ingredients.inventory": {
                $in: validIds
            }
        }).select("dish ingredients");

        const affectedDishIds = [];

        for (const recipe of recipes) {
            const ingredientIds = recipe.ingredients.map(
                (ingredient) => ingredient.inventory
            );

            const inventoryItems = await Inventory.find({
                _id: { $in: ingredientIds },
                restaurant: restaurantId
            }).select("_id currentStock isActive");

            const inventoryMap = new Map(
                inventoryItems.map((item) => [
                    String(item._id),
                    item
                ])
            );

            const hasInsufficientStock = recipe.ingredients.some(
                (ingredient) => {
                    const inventory = inventoryMap.get(
                        String(ingredient.inventory)
                    );

                    return (
                        !inventory ||
                        !inventory.isActive ||
                        inventory.currentStock < ingredient.quantity
                    );
                }
            );

            if (hasInsufficientStock) {
                await Dish.updateOne(
                    {
                        _id: recipe.dish,
                        restaurant: restaurantId
                    },
                    {
                        $set: {
                            isAvailable: false
                        }
                    }
                );

                affectedDishIds.push(recipe.dish);
            }
        }

        return affectedDishIds;
    } catch (error) {
        console.error("Dish availability sync error:", error);
    }
};

// LOW STOCK NOTIFICATION
const checkAndNotifyLowStock = async (inventoryId, restaurantId) => {
    try {
        const item = await Inventory.findOne({
            _id: inventoryId,
            restaurant: restaurantId,
            isActive: true
        });

        if (!item) return;

        const isLowStock =
            item.currentStock <= item.minimumStock;

        // Reset alert when stock is replenished.
        if (!isLowStock) {
            if (item.lowStockAlertActive) {
                await Inventory.updateOne(
                    {
                        _id: item._id,
                        restaurant: restaurantId
                    },
                    {
                        $set: {
                            lowStockAlertActive: false
                        }
                    }
                );
            }

            return;
        }

        // Activate only once during the current low-stock period.
        const activatedItem = await Inventory.findOneAndUpdate(
            {
                _id: item._id,
                restaurant: restaurantId,
                isActive: true,
                lowStockAlertActive: { $ne: true },
                $expr: {
                    $lte: ["$currentStock", "$minimumStock"]
                }
            },
            {
                $set: {
                    lowStockAlertActive: true
                }
            },
            {
                new: true
            }
        );

        if (!activatedItem) return;

        const managers = await User.find({
            restaurant: restaurantId,
            role: "Manager"
        }).select("_id");

        if (!managers.length) {
            console.warn(
                `No Manager found for low-stock item: ${item.itemName}`
            );
            return;
        }

        const stockStatus = activatedItem.currentStock <= 0
            ? "Out of Stock"
            : "Low Stock";

        const title = stockStatus === "Out of Stock"
            ? "Inventory Item Out of Stock"
            : "Low Inventory Stock Alert";

        const message =
            `${activatedItem.itemName} is ${stockStatus}. ` +
            `Current stock: ${activatedItem.currentStock} ${activatedItem.unit}. ` +
            `Minimum stock: ${activatedItem.minimumStock} ${activatedItem.unit}. ` +
            "Please replenish the inventory.";

        const alertId = new mongoose.Types.ObjectId();

        await Notification.insertMany(
            managers.map((manager) => ({
                restaurant: restaurantId,
                recipient: manager._id,
                title,
                message,
                type: "System",
                relatedId: activatedItem._id,
                dedupeKey:
                    `LOW-STOCK-${restaurantId}-${activatedItem._id}-${alertId}`
            }))
        );
    } catch (error) {
        console.error(
            "Purchase Low Stock Notification Error:",
            error
        );
    }
};

// PROCESS STOCK ALERTS AFTER PURCHASE STOCK CHANGES
const processInventoryChanges = async (
    restaurantId,
    inventoryIds
) => {
    const uniqueIds = [
        ...new Set(inventoryIds.map((id) => String(id)))
    ];

    for (const inventoryId of uniqueIds) {
        await checkAndNotifyLowStock(
            inventoryId,
            restaurantId
        );
    }

    await syncDishAvailability(
        restaurantId,
        uniqueIds
    );
};

// CREATE PURCHASE
export const createPurchase = async (req, res) => {
    let session;

    try {
        const restaurantId = getValidRestaurantId(req);
        const userId = req.user?._id;

        if (!userId) {
            return res.status(401).json({
                success: false,
                message: "Authenticated user not found."
            });
        }

        const {
            supplier,
            purchaseDate,
            items,
            discount = 0,
            paidAmount = 0,
            paymentMethod = "Cash",
            invoiceNumber = "",
            notes = ""
        } = req.body;

        if (!mongoose.Types.ObjectId.isValid(supplier)) {
            return res.status(400).json({
                success: false,
                message: "Valid supplier is required."
            });
        }

        if (!Array.isArray(items) || items.length === 0) {
            return res.status(400).json({
                success: false,
                message: "At least one purchase item is required."
            });
        }

        const validPaymentMethods = [
            "Cash",
            "UPI",
            "Card",
            "Bank Transfer",
            "Cheque",
            "Other"
        ];

        if (!validPaymentMethods.includes(paymentMethod)) {
            return res.status(400).json({
                success: false,
                message: "Invalid payment method."
            });
        }

        const validDate = purchaseDate
            ? new Date(purchaseDate)
            : new Date();

        if (Number.isNaN(validDate.getTime())) {
            return res.status(400).json({
                success: false,
                message: "Invalid purchase date."
            });
        }

        const cleanDiscount = numberValue(discount, "Discount");
        const cleanPaidAmount = numberValue(paidAmount, "Paid amount");

        session = await mongoose.startSession();

        let createdPurchase;

        await session.withTransaction(async () => {
            const supplierExists = await Supplier.findOne({
                _id: supplier,
                restaurant: restaurantId,
                isActive: true
            }).session(session);

            if (!supplierExists) {
                const error = new Error(
                    "Active supplier not found for this restaurant."
                );
                error.statusCode = 404;
                throw error;
            }

            const inventoryIds = items.map((item) => item.inventory);

            if (
                inventoryIds.some(
                    (id) => !mongoose.Types.ObjectId.isValid(id)
                )
            ) {
                const error = new Error("Invalid inventory item ID.");
                error.statusCode = 400;
                throw error;
            }

            if (
                new Set(inventoryIds.map(String)).size !== inventoryIds.length
            ) {
                const error = new Error(
                    "Duplicate inventory items are not allowed in one purchase. Combine their quantities."
                );
                error.statusCode = 400;
                throw error;
            }

            const inventoryRecords = await Inventory.find({
                _id: { $in: inventoryIds },
                restaurant: restaurantId,
                isActive: true
            }).session(session);

            if (inventoryRecords.length !== items.length) {
                const error = new Error(
                    "One or more inventory items were not found in this restaurant."
                );
                error.statusCode = 400;
                throw error;
            }

            const inventoryMap = new Map(
                inventoryRecords.map((item) => [
                    String(item._id),
                    item
                ])
            );

            let subtotal = 0;
            let totalGST = 0;
            const purchaseItems = [];

            for (const enteredItem of items) {
                const inventory = inventoryMap.get(
                    String(enteredItem.inventory)
                );

                const quantity = numberValue(
                    enteredItem.quantity,
                    "Quantity",
                    false
                );

                const purchasePrice = numberValue(
                    enteredItem.purchasePrice,
                    "Purchase price"
                );

                const gstPercentage = numberValue(
                    enteredItem.gstPercentage ?? 0,
                    "GST percentage"
                );

                if (gstPercentage > 100) {
                    const error = new Error(
                        "GST percentage cannot exceed 100."
                    );
                    error.statusCode = 400;
                    throw error;
                }

                const baseAmount = roundMoney(
                    quantity * purchasePrice
                );

                const gstAmount = roundMoney(
                    baseAmount * gstPercentage / 100
                );

                const totalAmount = roundMoney(
                    baseAmount + gstAmount
                );

                subtotal += baseAmount;
                totalGST += gstAmount;

                purchaseItems.push({
                    inventory: inventory._id,
                    itemName: inventory.itemName,
                    quantity,
                    unit: inventory.unit,
                    purchasePrice,
                    gstPercentage,
                    gstAmount,
                    totalAmount
                });
            }

            subtotal = roundMoney(subtotal);
            totalGST = roundMoney(totalGST);

            const grandTotal = roundMoney(
                subtotal + totalGST - cleanDiscount
            );

            if (grandTotal < 0) {
                const error = new Error(
                    "Discount cannot exceed subtotal plus GST."
                );
                error.statusCode = 400;
                throw error;
            }

            if (cleanPaidAmount > grandTotal) {
                const error = new Error(
                    "Paid amount cannot exceed grand total."
                );
                error.statusCode = 400;
                throw error;
            }

            const dueAmount = roundMoney(
                grandTotal - cleanPaidAmount
            );

            const purchaseNumber = generatePurchaseNumber();

            const purchaseRecords = await Purchase.create(
                [
                    {
                        restaurant: restaurantId,
                        purchaseNumber,
                        supplier,
                        purchaseDate: validDate,
                        items: purchaseItems,
                        subtotal,
                        totalGST,
                        discount: cleanDiscount,
                        grandTotal,
                        paidAmount: cleanPaidAmount,
                        dueAmount,
                        paymentStatus: calculatePaymentStatus(
                            cleanPaidAmount,
                            grandTotal
                        ),
                        paymentMethod,
                        invoiceNumber: invoiceNumber.trim(),
                        notes: notes.trim(),
                        purchaseStatus: "Received",
                        createdBy: userId
                    }
                ],
                { session }
            );

            createdPurchase = purchaseRecords[0];

            for (const purchaseItem of purchaseItems) {
                const inventory = inventoryMap.get(
                    String(purchaseItem.inventory)
                );

                const previousStock = inventory.currentStock;
                const newStock = roundMoney(
                    previousStock + purchaseItem.quantity
                );

                if (
                    inventory.maximumStock !== null &&
                    newStock > inventory.maximumStock
                ) {
                    const error = new Error(
                        `${inventory.itemName}: purchase exceeds maximum stock limit.`
                    );
                    error.statusCode = 400;
                    throw error;
                }

                const updatedInventory = await Inventory.findOneAndUpdate(
                    {
                        _id: inventory._id,
                        restaurant: restaurantId,
                        currentStock: previousStock,
                        isActive: true
                    },
                    {
                        $set: {
                            currentStock: newStock,
                            purchasePrice: purchaseItem.purchasePrice
                        }
                    },
                    {
                        new: true,
                        session,
                        runValidators: true
                    }
                );

                if (!updatedInventory) {
                    const error = new Error(
                        `${inventory.itemName}: stock changed during purchase. Please retry.`
                    );
                    error.statusCode = 409;
                    throw error;
                }

                await StockTransaction.create(
                    [
                        {
                            restaurant: restaurantId,
                            inventory: inventory._id,
                            transactionType: "Stock In",
                            quantity: purchaseItem.quantity,
                            previousStock,
                            newStock,
                            reason: "Purchase received",
                            reference: createdPurchase.purchaseNumber,
                            performedBy: userId
                        }
                    ],
                    { session }
                );
            }
        });

        // Run after transaction commits successfully.
        const affectedInventoryIds = createdPurchase.items.map(
            (item) => item.inventory
        );

        await processInventoryChanges(
            restaurantId,
            affectedInventoryIds
        );

        return res.status(201).json({
            success: true,
            message: "Purchase created, inventory stock updated and stock alerts synchronized successfully.",
            purchase: createdPurchase
        });
    } catch (error) {
        return handleError(res, error);
    } finally {
        if (session) {
            await session.endSession();
        }
    }
};

// GET ALL PURCHASES
export const getPurchases = async (req, res) => {
    try {
        const restaurantId = getValidRestaurantId(req);

        const {
            search = "",
            paymentStatus = "",
            purchaseStatus = "",
            supplier = "",
            startDate,
            endDate,
            page = 1,
            limit = 10
        } = req.query;

        const currentPage = Math.max(1, Number(page) || 1);
        const pageLimit = Math.min(100, Math.max(1, Number(limit) || 10));

        const query = {
            restaurant: restaurantId
        };

        if (search.trim()) {
            const escaped = search.trim().replace(
                /[.*+?^${}()|[\]\\]/g,
                "\\$&"
            );

            query.$or = [
                { purchaseNumber: { $regex: escaped, $options: "i" } },
                { invoiceNumber: { $regex: escaped, $options: "i" } }
            ];
        }

        if (paymentStatus) {
            query.paymentStatus = paymentStatus;
        }

        if (purchaseStatus) {
            query.purchaseStatus = purchaseStatus;
        }

        if (supplier) {
            if (!mongoose.Types.ObjectId.isValid(supplier)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid supplier ID."
                });
            }

            query.supplier = supplier;
        }

        if (startDate || endDate) {
            query.purchaseDate = {};

            if (startDate) {
                const start = new Date(startDate);

                if (Number.isNaN(start.getTime())) {
                    return res.status(400).json({
                        success: false,
                        message: "Invalid start date."
                    });
                }

                query.purchaseDate.$gte = start;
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
                query.purchaseDate.$lte = end;
            }
        }

        const [purchases, totalPurchases] = await Promise.all([
            Purchase.find(query)
                .populate("supplier", "supplierName phone")
                .populate("createdBy", "name username")
                .sort({ purchaseDate: -1 })
                .skip((currentPage - 1) * pageLimit)
                .limit(pageLimit),

            Purchase.countDocuments(query)
        ]);

        return res.status(200).json({
            success: true,
            count: purchases.length,
            totalPurchases,
            currentPage,
            totalPages: Math.ceil(totalPurchases / pageLimit),
            purchases
        });
    } catch (error) {
        return handleError(res, error);
    }
};

// GET PURCHASE DETAILS
export const getPurchaseById = async (req, res) => {
    try {
        const restaurantId = getValidRestaurantId(req);
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid purchase ID."
            });
        }

        const purchase = await Purchase.findOne({
            _id: id,
            restaurant: restaurantId
        })
            .populate("supplier")
            .populate("items.inventory", "itemName category sku unit")
            .populate("createdBy", "name username");

        if (!purchase) {
            return res.status(404).json({
                success: false,
                message: "Purchase not found."
            });
        }

        return res.status(200).json({
            success: true,
            purchase
        });
    } catch (error) {
        return handleError(res, error);
    }
};

// ADD PAYMENT TO PURCHASE
export const addPurchasePayment = async (req, res) => {
    let session;

    try {
        const restaurantId = getValidRestaurantId(req);
        const { id } = req.params;

        const amount = numberValue(
            req.body.amount,
            "Payment amount",
            false
        );

        const validMethods = [
            "Cash",
            "UPI",
            "Card",
            "Bank Transfer",
            "Cheque",
            "Other"
        ];

        const method = req.body.paymentMethod || "Cash";

        if (!validMethods.includes(method)) {
            return res.status(400).json({
                success: false,
                message: "Invalid payment method."
            });
        }

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid purchase ID."
            });
        }

        session = await mongoose.startSession();

        let updatedPurchase;

        await session.withTransaction(async () => {
            const purchase = await Purchase.findOne({
                _id: id,
                restaurant: restaurantId,
                purchaseStatus: "Received"
            }).session(session);

            if (!purchase) {
                const error = new Error(
                    "Received purchase not found."
                );
                error.statusCode = 404;
                throw error;
            }

            if (amount > purchase.dueAmount) {
                const error = new Error(
                    "Payment cannot exceed the outstanding due amount."
                );
                error.statusCode = 400;
                throw error;
            }

            purchase.paidAmount = roundMoney(
                purchase.paidAmount + amount
            );

            purchase.dueAmount = roundMoney(
                purchase.grandTotal - purchase.paidAmount
            );

            purchase.paymentStatus = calculatePaymentStatus(
                purchase.paidAmount,
                purchase.grandTotal
            );

            purchase.paymentMethod = method;

            await purchase.save({ session });

            updatedPurchase = purchase;
        });

        return res.status(200).json({
            success: true,
            message: "Purchase payment recorded successfully.",
            purchase: updatedPurchase
        });
    } catch (error) {
        return handleError(res, error);
    } finally {
        if (session) {
            await session.endSession();
        }
    }
};

// CANCEL PURCHASE AND REVERSE STOCK
export const cancelPurchase = async (req, res) => {
    let session;

    try {
        const restaurantId = getValidRestaurantId(req);
        const userId = req.user?._id;
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid purchase ID."
            });
        }

        session = await mongoose.startSession();

        let cancelledPurchase;

        await session.withTransaction(async () => {
            const purchase = await Purchase.findOne({
                _id: id,
                restaurant: restaurantId,
                purchaseStatus: "Received"
            }).session(session);

            if (!purchase) {
                const error = new Error(
                    "Received purchase not found or already cancelled."
                );
                error.statusCode = 404;
                throw error;
            }

            if (purchase.paidAmount > 0) {
                const error = new Error(
                    "A purchase with recorded payments cannot be cancelled. Resolve the supplier payment first."
                );
                error.statusCode = 400;
                throw error;
            }

            for (const purchaseItem of purchase.items) {
                const inventory = await Inventory.findOne({
                    _id: purchaseItem.inventory,
                    restaurant: restaurantId,
                    isActive: true
                }).session(session);

                if (!inventory) {
                    const error = new Error(
                        `${purchaseItem.itemName}: inventory item not found or inactive.`
                    );
                    error.statusCode = 400;
                    throw error;
                }

                const previousStock = inventory.currentStock;
                const newStock = roundMoney(
                    previousStock - purchaseItem.quantity
                );

                if (newStock < 0) {
                    const error = new Error(
                        `${purchaseItem.itemName}: insufficient stock to reverse purchase.`
                    );
                    error.statusCode = 400;
                    throw error;
                }

                const updated = await Inventory.findOneAndUpdate(
                    {
                        _id: inventory._id,
                        restaurant: restaurantId,
                        currentStock: previousStock,
                        isActive: true
                    },
                    {
                        $set: {
                            currentStock: newStock
                        }
                    },
                    {
                        new: true,
                        session,
                        runValidators: true
                    }
                );

                if (!updated) {
                    const error = new Error(
                        `${purchaseItem.itemName}: stock changed during cancellation. Please retry.`
                    );
                    error.statusCode = 409;
                    throw error;
                }

                await StockTransaction.create(
                    [
                        {
                            restaurant: restaurantId,
                            inventory: inventory._id,
                            transactionType: "Stock Out",
                            quantity: purchaseItem.quantity,
                            previousStock,
                            newStock,
                            reason: "Purchase cancellation",
                            reference: purchase.purchaseNumber,
                            performedBy: userId
                        }
                    ],
                    { session }
                );
            }

            purchase.purchaseStatus = "Cancelled";
            cancelledPurchase = await purchase.save({ session });
        });

        // Run after stock reversal transaction commits.
        const affectedInventoryIds = cancelledPurchase.items.map(
            (item) => item.inventory
        );

        await processInventoryChanges(
            restaurantId,
            affectedInventoryIds
        );

        return res.status(200).json({
            success: true,
            message: "Purchase cancelled, stock reversed, dish availability synchronized and low-stock alerts checked successfully.",
            purchase: cancelledPurchase
        });
    } catch (error) {
        return handleError(res, error);
    } finally {
        if (session) {
            await session.endSession();
        }
    }
};

export default {
    createPurchase,
    getPurchases,
    getPurchaseById,
    addPurchasePayment,
    cancelPurchase
};
