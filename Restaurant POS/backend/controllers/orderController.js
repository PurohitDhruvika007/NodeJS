
import asyncHandler from "express-async-handler";
import mongoose from "mongoose";
import crypto from "crypto";

import Order from "../models/Order.js";
import Payment from "../models/Payment.js";
import Dish from "../models/Dish.js";
import Table from "../models/Table.js";
import WaitingList from "../models/WaitingList.js";
import User from "../models/User.js";
import Notification from "../models/Notification.js";
import Inventory from "../models/Inventory.js";
import Recipe from "../models/Recipe.js";
import StockTransaction from "../models/StockTransaction.js";

import syncCustomerFromOrder from "../services/customerService.js";
import { syncDishesForInventory } from "../utils/dishAvailability.js";

const getRestaurantId = (req) => {
    const id = req.user?.restaurant?._id || req.user?.restaurant;

    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
        const error = new Error("Your account is not linked to a valid restaurant.");
        error.statusCode = 403;
        throw error;
    }

    return id;
};

const generateOrderId = () => {
    return `ORD-${Date.now()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
};

const getPopulatedOrder = async (id, restaurantId) => {
    return Order.findOne({
        _id: id,
        restaurant: restaurantId
    })
        .populate("employee", "name email")
        .populate("table")
        .populate("items.dish")
        .populate("kitchenItems.dish");
};

const checkOrderAccess = (order, user, restaurantId) => {
    if (String(order.restaurant) !== String(restaurantId)) {
        const error = new Error("You are not allowed to access this order.");
        error.statusCode = 403;
        throw error;
    }

    const employeeId = order.employee?._id || order.employee;

    if (
        user.role === "Employee" &&
        String(employeeId) !== String(user._id)
    ) {
        const error = new Error("You are not allowed to access this order.");
        error.statusCode = 403;
        throw error;
    }

    if (user.role === "Kitchen" && order.isPublicOrder) {
        const isOnlineOrder = order.orderType === "Online";

        const isAccepted = isOnlineOrder
            ? ["Accepted", "Preparing", "Ready"].includes(order.onlineOrderStatus)
            : Boolean(employeeId);

        if (!isAccepted) {
            const error = new Error("This public order has not been accepted yet.");
            error.statusCode = 403;
            throw error;
        }
    }
};

const checkOrderEditable = async (order, mongoSession, restaurantId) => {
    if (["Completed", "Cancelled"].includes(order.status)) {
        const error = new Error("This order can no longer be modified.");
        error.statusCode = 400;
        throw error;
    }

    const paymentExists = await Payment.exists({
        restaurant: restaurantId,
        order: order._id,
        status: "Success"
    }).session(mongoSession);

    if (
        order.paymentStatus !== "Unpaid" ||
        Number(order.amountPaid || 0) > 0 ||
        paymentExists
    ) {
        const error = new Error("Paid orders cannot be modified.");
        error.statusCode = 400;
        throw error;
    }
};

const calculateOrderItems = async (items, mongoSession, restaurantId) => {
    if (!Array.isArray(items) || items.length === 0) {
        const error = new Error("At least one dish is required.");
        error.statusCode = 400;
        throw error;
    }

    const normalizedItems = items.map((item) => ({
        dish: item.dish || item.dishId,
        quantity: Number(item.quantity)
    }));

    const dishIds = normalizedItems.map((item) => item.dish);

    if (
        dishIds.some((id) => !mongoose.Types.ObjectId.isValid(id)) ||
        new Set(dishIds.map(String)).size !== dishIds.length
    ) {
        const error = new Error("Invalid or duplicate dish selected.");
        error.statusCode = 400;
        throw error;
    }

    const dishes = await Dish.find({
        _id: { $in: dishIds },
        restaurant: restaurantId,
        isAvailable: true
    }).session(mongoSession);

    if (dishes.length !== dishIds.length) {
        const error = new Error("One or more selected dishes are unavailable.");
        error.statusCode = 400;
        throw error;
    }

    let subtotal = 0;
    let gstAmount = 0;

    const calculatedItems = normalizedItems.map((item) => {
        const dish = dishes.find(
            (entry) => String(entry._id) === String(item.dish)
        );

        const quantity = item.quantity;

        if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100) {
            const error = new Error("Dish quantity must be between 1 and 100.");
            error.statusCode = 400;
            throw error;
        }

        const price = Number(dish.price);
        const gstRate = Number(dish.gstRate || 0);
        const costPrice = Number(dish.costPrice || 0);

        const itemSubtotal = price * quantity;
        const itemGst = itemSubtotal * gstRate / 100;

        subtotal += itemSubtotal;
        gstAmount += itemGst;

        return {
            dish: dish._id,
            name: dish.name,
            quantity,
            price,
            gstRate,
            costPrice,
            subtotal: itemSubtotal,
            gstAmount: itemGst
        };
    });

    return {
        items: calculatedItems,
        subtotal,
        gstAmount,
        totalAmount: Number((subtotal + gstAmount).toFixed(2))
    };
};

const sendNotification = async ({
    restaurantId,
    recipients,
    title,
    message,
    type = "New Order",
    relatedId
}) => {
    try {
        if (!title || !message || !type) return;

        const users = await User.find({
            restaurant: restaurantId,
            role: { $in: recipients },
            isActive: true
        }).select("_id");

        if (!users.length) return;

        await Notification.insertMany(
            users.map((user) => ({
                restaurant: restaurantId,
                recipient: user._id,
                title,
                message,
                type,
                relatedId: relatedId || null
            }))
        );
    } catch (error) {
        console.error("Order notification error:", error.message);
    }
};

const notifyOrder = async (
    restaurantId,
    title,
    message,
    relatedId
) => {
    await sendNotification({
        restaurantId,
        recipients: ["Manager", "Kitchen"],
        title,
        message,
        type: "New Order",
        relatedId
    });
};

// Convert recipe quantity into inventory stock unit.

// Convert recipe quantity into inventory stock unit.
const convertRecipeQuantityToStockUnit = (ingredient, inventory) => {
    const recipeQuantity = Number(ingredient.quantity);

    if (!Number.isFinite(recipeQuantity) || recipeQuantity <= 0) {
        const error = new Error(
            `Invalid recipe quantity for ${ingredient.ingredientName || "an ingredient"}.`
        );
        error.statusCode = 400;
        throw error;
    }

    const stockUnit = String(inventory.unit || "").trim();
    const selectedUnit = String(
        ingredient.unit || stockUnit
    ).trim();

    if (!stockUnit || !selectedUnit) {
        const error = new Error(
            `Missing unit information for "${inventory.itemName}".`
        );
        error.statusCode = 400;
        throw error;
    }

    // Recipe quantity is already in the inventory stock unit.
    // No conversion is needed.
    if (
        selectedUnit.toLowerCase() === stockUnit.toLowerCase()
    ) {
        return recipeQuantity;
    }

    const conversion = inventory.conversion;

    if (!conversion?.enabled) {
        const error = new Error(
            `Unit mismatch for "${inventory.itemName}". Recipe unit is ${selectedUnit}, but inventory unit is ${stockUnit}. Configure inventory conversion.`
        );
        error.statusCode = 400;
        throw error;
    }

    const recipeUnit = String(
        conversion.recipeUnit || ""
    ).trim();

    const conversionQuantity = Number(conversion.quantity);

    if (
        !recipeUnit ||
        !Number.isFinite(conversionQuantity) ||
        conversionQuantity <= 0
    ) {
        const error = new Error(
            `Invalid unit conversion configured for "${inventory.itemName}".`
        );
        error.statusCode = 400;
        throw error;
    }

    if (
        selectedUnit.toLowerCase() !== recipeUnit.toLowerCase()
    ) {
        const error = new Error(
            `Recipe unit mismatch for "${inventory.itemName}". Allowed units: ${stockUnit} or ${recipeUnit}.`
        );
        error.statusCode = 400;
        throw error;
    }

    // Example:
    // Recipe requires 250 g.
    // Inventory stock unit is kg.
    // 1 kg = 1000 g.
    // Deduct 250 / 1000 = 0.25 kg.
    return recipeQuantity / conversionQuantity;
};


// Deduct inventory using active dish recipes.

const deductRecipeInventory = async (
    order,
    restaurantId,
    userId,
    mongoSession
) => {
    if (order.stockDeducted) {
        const error = new Error(
            "Inventory has already been deducted for this order."
        );
        error.statusCode = 400;
        throw error;
    }

    const dishIds = order.items.map((item) => item.dish);

    const recipes = await Recipe.find({
        restaurant: restaurantId,
        dish: { $in: dishIds },
        isActive: true
    }).session(mongoSession);

    if (!recipes.length) {
        order.stockDeducted = true;
        order.stockDeductedAt = new Date();
        await order.save({ session: mongoSession });
        return [];
    }

    const recipeMap = new Map(
        recipes.map((recipe) => [String(recipe.dish), recipe])
    );

    // Collect ingredient quantities per inventory item.
    const requiredInventory = new Map();

    for (const orderItem of order.items) {
        const recipe = recipeMap.get(String(orderItem.dish));

        if (!recipe) continue;

        const dishQuantity = Number(orderItem.quantity);

        for (const ingredient of recipe.ingredients || []) {
            const inventoryId = String(ingredient.inventory);

            const recipeQuantity = Number(ingredient.quantity);

            if (
                !Number.isFinite(recipeQuantity) ||
                recipeQuantity <= 0 ||
                !Number.isFinite(dishQuantity) ||
                dishQuantity <= 0
            ) {
                const error = new Error(
                    `Invalid recipe quantity for ${ingredient.ingredientName || "an ingredient"}.`
                );
                error.statusCode = 400;
                throw error;
            }

            if (!requiredInventory.has(inventoryId)) {
                requiredInventory.set(inventoryId, {
                    inventory: ingredient.inventory,
                    name: ingredient.ingredientName || "Ingredient",
                    ingredients: []
                });
            }

            requiredInventory.get(inventoryId).ingredients.push({
                ingredient,
                dishQuantity
            });
        }
    }

    const inventoryChanges = [];

    for (const required of requiredInventory.values()) {
        const inventory = await Inventory.findOne({
            _id: required.inventory,
            restaurant: restaurantId,
            isActive: true
        }).session(mongoSession);

        if (!inventory) {
            const error = new Error(
                `Inventory item "${required.name}" was not found or is inactive.`
            );
            error.statusCode = 400;
            throw error;
        }

        // Convert each recipe ingredient separately into stock units.
        let requiredStockQuantity = 0;

        for (const entry of required.ingredients) {
            const convertedQuantity =
                convertRecipeQuantityToStockUnit(
                    entry.ingredient,
                    inventory
                );

            requiredStockQuantity +=
                convertedQuantity * entry.dishQuantity;
        }

        requiredStockQuantity = Number(
            requiredStockQuantity.toFixed(6)
        );

        if (
            !Number.isFinite(requiredStockQuantity) ||
            requiredStockQuantity <= 0
        ) {
            const error = new Error(
                `Invalid converted stock quantity for "${inventory.itemName}".`
            );
            error.statusCode = 400;
            throw error;
        }

        const previousStock = Number(inventory.currentStock || 0);

        if (previousStock < requiredStockQuantity) {
            const error = new Error(
                `Insufficient stock for "${inventory.itemName}". Available: ${previousStock} ${inventory.unit}, Required: ${requiredStockQuantity} ${inventory.unit}.`
            );
            error.statusCode = 400;
            throw error;
        }

        const updatedInventory = await Inventory.findOneAndUpdate(
            {
                _id: inventory._id,
                restaurant: restaurantId,
                isActive: true,
                currentStock: {
                    $gte: requiredStockQuantity
                }
            },
            {
                $inc: {
                    currentStock: -requiredStockQuantity
                }
            },
            {
                new: true,
                session: mongoSession,
                runValidators: true
            }
        );

        if (!updatedInventory) {
            const error = new Error(
                `Insufficient stock for "${inventory.itemName}". Please refresh inventory and try again.`
            );
            error.statusCode = 400;
            throw error;
        }

        const newStock = Number(
            updatedInventory.currentStock || 0
        );

        await StockTransaction.create(
            [{
                restaurant: restaurantId,
                inventory: inventory._id,
                transactionType: "Stock Out",
                quantity: requiredStockQuantity,
                previousStock,
                newStock,
                reason: `Recipe consumption for completed order ${order.orderId}`,
                reference: order.orderId,
                performedBy: userId,
                transactionDate: new Date()
            }],
            { session: mongoSession }
        );

        inventoryChanges.push({
            inventoryId: inventory._id,
            itemName: updatedInventory.itemName,
            currentStock: newStock,
            minimumStock: Number(
                updatedInventory.minimumStock || 0
            ),
            unit: updatedInventory.unit
        });
    }

    order.stockDeducted = true;
    order.stockDeductedAt = new Date();

    await order.save({ session: mongoSession });

    return inventoryChanges;
};


// Notify Managers once when inventory reaches or falls below minimum stock.
const checkAndNotifyLowStock = async (inventoryId, restaurantId) => {
    try {
        const inventory = await Inventory.findOne({
            _id: inventoryId,
            restaurant: restaurantId,
            isActive: true
        });

        if (!inventory) return;

        const currentStock = Number(inventory.currentStock || 0);
        const minimumStock = Number(inventory.minimumStock || 0);

        if (currentStock > minimumStock) {
            await Inventory.updateOne(
                {
                    _id: inventoryId,
                    restaurant: restaurantId
                },
                {
                    $set: {
                        lowStockAlertActive: false
                    }
                }
            );

            return;
        }

        const claimedInventory = await Inventory.findOneAndUpdate(
            {
                _id: inventoryId,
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

        if (!claimedInventory) return;

        const managers = await User.find({
            restaurant: restaurantId,
            role: "Manager",
            isActive: true
        }).select("_id");

        if (!managers.length) return;

        const isOutOfStock = Number(claimedInventory.currentStock) <= 0;

        const title = isOutOfStock
            ? "Inventory Out of Stock"
            : "Low Inventory Stock Alert";

        const message =
            `${claimedInventory.itemName} ${isOutOfStock ? "is out of stock" : "has reached low stock"}. ` +
            `Current stock: ${claimedInventory.currentStock} ${claimedInventory.unit}. ` +
            `Minimum stock: ${claimedInventory.minimumStock} ${claimedInventory.unit}.`;

        await Notification.insertMany(
            managers.map((manager) => ({
                restaurant: restaurantId,
                recipient: manager._id,
                title,
                message,
                type: "System",
                relatedId: claimedInventory._id
            }))
        );
    } catch (error) {
        console.error("Low stock notification error:", error.message);
    }
};

const processCompletedOrderInventory = async (
    restaurantId,
    inventoryChanges
) => {
    if (!inventoryChanges?.length) return;

    const inventoryIds = [
        ...new Map(
            inventoryChanges.map((item) => [
                String(item.inventoryId),
                item.inventoryId
            ])
        ).values()
    ];

    try {
        await syncDishesForInventory(inventoryIds, restaurantId);
    } catch (error) {
        console.error("Dish availability sync error:", error.message);
    }

    for (const inventoryId of inventoryIds) {
        await checkAndNotifyLowStock(inventoryId, restaurantId);
    }
};

const reconcileKitchenItems = (order, newItems) => {
    if (!Array.isArray(order.kitchenItems)) {
        order.kitchenItems = [];
    }

    const oldKitchenItems = order.kitchenItems;

    const dishIds = new Set([
        ...oldKitchenItems.map((item) => String(item.dish || "")),
        ...newItems.map((item) => String(item.dish || ""))
    ]);

    for (const dishId of dishIds) {
        const targetItem = newItems.find(
            (item) => String(item.dish) === dishId
        );

        const targetQuantity = targetItem?.quantity || 0;

        const existingItems = oldKitchenItems.filter(
            (item) => String(item.dish || "") === dishId
        );

        const currentQuantity = existingItems.reduce(
            (total, item) => total + Number(item.quantity || 0),
            0
        );

        if (targetQuantity > currentQuantity) {
            const addedQuantity = targetQuantity - currentQuantity;

            order.kitchenItems.push({
                dish: targetItem.dish,
                name: targetItem.name,
                quantity: addedQuantity,
                status: "Pending",
                createdAt: new Date()
            });

            continue;
        }

        if (targetQuantity < currentQuantity) {
            let quantityToRemove = currentQuantity - targetQuantity;

            const removalPriority = ["Pending", "Preparing", "Ready"];

            for (const status of removalPriority) {
                for (const kitchenItem of existingItems) {
                    if (
                        quantityToRemove <= 0 ||
                        kitchenItem.status !== status
                    ) {
                        continue;
                    }

                    const availableQuantity = Number(kitchenItem.quantity || 0);

                    const removeQuantity = Math.min(
                        availableQuantity,
                        quantityToRemove
                    );

                    kitchenItem.quantity -= removeQuantity;
                    quantityToRemove -= removeQuantity;
                }
            }
        }
    }

    order.kitchenItems = order.kitchenItems.filter(
        (item) => Number(item.quantity) > 0
    );
};

const syncOrderStatusFromKitchenItems = (order) => {
    if (["Completed", "Cancelled"].includes(order.status)) {
        return order.status;
    }

    const activeItems = (order.kitchenItems || []).filter(
        (item) => Number(item.quantity || 0) > 0
    );

    if (activeItems.length === 0) {
        return order.status;
    }

    const statuses = activeItems.map((item) => item.status);

    let nextStatus;

    if (statuses.includes("Pending")) {
        nextStatus = "Pending";
    } else if (statuses.includes("Preparing")) {
        nextStatus = "Preparing";
    } else if (statuses.every((status) => status === "Ready")) {
        nextStatus = "Ready";
    } else {
        nextStatus = "Pending";
    }

    order.set("status", nextStatus);
    order.markModified("status");
    order.markModified("kitchenItems");

    return nextStatus;
};

const releaseTableIfNoActiveOrders = async (
    tableId,
    mongoSession,
    restaurantId
) => {
    if (!tableId) return;

    const activeOrder = await Order.exists({
        restaurant: restaurantId,
        table: tableId,
        status: { $ne: "Cancelled" },
        $or: [
            { status: { $ne: "Completed" } },
            { paymentStatus: { $ne: "Paid" } }
        ]
    }).session(mongoSession);

    if (activeOrder) return;

    const table = await Table.findOne({
        _id: tableId,
        restaurant: restaurantId,
        isActive: true,
        status: { $in: ["Occupied", "Reserved"] }
    }).session(mongoSession);

    if (!table) return;

    const nextCustomer = await WaitingList.findOne({
        restaurant: restaurantId,
        status: "Waiting",
        customerCount: { $lte: table.capacity }
    })
        .sort({ queuePosition: 1, createdAt: 1 })
        .session(mongoSession);

    if (nextCustomer) {
        table.status = "Reserved";
        nextCustomer.status = "Called";
        nextCustomer.table = table._id;

        await nextCustomer.save({ session: mongoSession });
    } else {
        table.status = "Available";
    }

    await table.save({ session: mongoSession });
};

// Create order
export const createOrder = asyncHandler(async (req, res) => {
    const restaurantId = getRestaurantId(req);

    const {
        tableId,
        items,
        customerName,
        customerPhone,
        customerCount,
        orderType = "Dine-in"
    } = req.body;

    if (!["Dine-in", "Takeaway"].includes(orderType)) {
        res.status(400);
        throw new Error("Invalid order type.");
    }

    if (
        orderType === "Dine-in" &&
        (!tableId || !mongoose.Types.ObjectId.isValid(tableId))
    ) {
        res.status(400);
        throw new Error("Valid table ID is required for Dine-in orders.");
    }

    if (
        customerPhone &&
        !/^\d{10}$/.test(String(customerPhone).trim())
    ) {
        res.status(400);
        throw new Error("Customer phone must contain exactly 10 digits.");
    }

    const mongoSession = await mongoose.startSession();
    let createdOrder;

    try {
        await mongoSession.withTransaction(async () => {
            let table = null;
            let count = Number(customerCount ?? 1);

            if (orderType === "Dine-in") {
                table = await Table.findOne({
                    _id: tableId,
                    restaurant: restaurantId,
                    isActive: true,
                    status: { $in: ["Available", "Reserved", "Occupied"] }
                }).session(mongoSession);

                if (!table) {
                    const error = new Error("Selected table is not available.");
                    error.statusCode = 400;
                    throw error;
                }

                if (
                    !Number.isInteger(count) ||
                    count < 1 ||
                    count > table.capacity
                ) {
                    const error = new Error(
                        "Customer count exceeds table capacity or is invalid."
                    );
                    error.statusCode = 400;
                    throw error;
                }

                if (table.status === "Reserved") {
                    const waitingEntry = await WaitingList.findOne({
                        restaurant: restaurantId,
                        table: table._id,
                        status: "Called"
                    }).session(mongoSession);

                    if (!waitingEntry) {
                        const error = new Error(
                            "This table is reserved for a waiting-list customer."
                        );
                        error.statusCode = 400;
                        throw error;
                    }

                    waitingEntry.status = "Seated";

                    await waitingEntry.save({ session: mongoSession });
                }
            } else if (!Number.isInteger(count) || count < 1) {
                const error = new Error("Customer count must be at least 1.");
                error.statusCode = 400;
                throw error;
            }

            const calculated = await calculateOrderItems(
                items,
                mongoSession,
                restaurantId
            );

            const kitchenItems = calculated.items.map((item) => ({
                dish: item.dish,
                name: item.name,
                quantity: item.quantity,
                status: "Pending",
                createdAt: new Date()
            }));

            const [order] = await Order.create(
                [{
                    restaurant: restaurantId,
                    orderId: generateOrderId(),
                    employee: req.user._id,
                    orderType,
                    table: table?._id || null,
                    customerName: customerName?.trim() || "",
                    customerPhone: customerPhone?.trim() || "",
                    customerCount: count,
                    ...calculated,
                    kitchenItems,
                    amountPaid: 0,
                    paymentStatus: "Unpaid",
                    status: "Pending"
                }],
                { session: mongoSession }
            );

            await syncCustomerFromOrder(order, mongoSession);

            if (table) {
                table.status = "Occupied";
                await table.save({ session: mongoSession });
            }

            createdOrder = order;
        });

        await notifyOrder(
            restaurantId,
            "New Order",
            `New ${createdOrder.orderType} order ${createdOrder.orderId} has been placed.`,
            createdOrder._id
        );

        const populatedOrder = await getPopulatedOrder(
            createdOrder._id,
            restaurantId
        );

        res.status(201).json({
            success: true,
            message: "Order created successfully.",
            order: populatedOrder
        });
    } finally {
        await mongoSession.endSession();
    }
});

// Get orders
export const getOrders = asyncHandler(async (req, res) => {
    const restaurantId = getRestaurantId(req);

    const { status, paymentStatus, tableId, activeOnly, orderType } = req.query;

    const filter = {
        restaurant: restaurantId
    };

    if (req.user.role === "Kitchen") {
        filter.$or = [
            { isPublicOrder: { $ne: true } },
            {
                isPublicOrder: true,
                orderType: "Online",
                onlineOrderStatus: {
                    $in: ["Accepted", "Preparing", "Ready"]
                }
            },
            {
                isPublicOrder: true,
                orderType: { $ne: "Online" },
                employee: { $ne: null }
            }
        ];
    }

    if (req.user.role === "Employee") {
        filter.employee = req.user._id;
    }

    if (status) {
        filter.status = status;
    }

    if (paymentStatus) {
        filter.paymentStatus = paymentStatus;
    }

    if (orderType) {
        if (!["Dine-in", "Takeaway", "Online"].includes(orderType)) {
            res.status(400);
            throw new Error("Invalid order type.");
        }

        filter.orderType = orderType;
    }

    if (tableId) {
        if (!mongoose.Types.ObjectId.isValid(tableId)) {
            res.status(400);
            throw new Error("Invalid table ID.");
        }

        filter.table = tableId;
    }

    if (activeOnly === "true") {
        filter.status = { $ne: "Cancelled" };
        filter.paymentStatus = "Unpaid";
    }

    const orders = await Order.find(filter)
        .populate("employee", "name email")
        .populate("table")
        .populate("items.dish")
        .populate("kitchenItems.dish")
        .sort({ createdAt: -1 });

    res.status(200).json({
        success: true,
        count: orders.length,
        orders
    });
});

// Get single order
export const getOrderById = asyncHandler(async (req, res) => {
    const restaurantId = getRestaurantId(req);

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        res.status(400);
        throw new Error("Invalid order ID.");
    }

    const order = await getPopulatedOrder(req.params.id, restaurantId);

    if (!order) {
        res.status(404);
        throw new Error("Order not found.");
    }

    checkOrderAccess(order, req.user, restaurantId);

    res.status(200).json({
        success: true,
        order
    });
});

// Update order items
export const updateOrder = asyncHandler(async (req, res) => {
    const restaurantId = getRestaurantId(req);
    const { items } = req.body;

    const mongoSession = await mongoose.startSession();

    let updatedOrder;
    let hasNewKitchenItems = false;

    try {
        await mongoSession.withTransaction(async () => {
            const order = await Order.findOne({
                _id: req.params.id,
                restaurant: restaurantId
            }).session(mongoSession);

            if (!order) {
                const error = new Error("Order not found.");
                error.statusCode = 404;
                throw error;
            }

            checkOrderAccess(order, req.user, restaurantId);
            await checkOrderEditable(order, mongoSession, restaurantId);

            const calculated = await calculateOrderItems(
                items,
                mongoSession,
                restaurantId
            );

            const previousKitchenQuantities = new Map();

            for (const kitchenItem of order.kitchenItems || []) {
                const dishId = String(kitchenItem.dish || "");

                previousKitchenQuantities.set(
                    dishId,
                    (previousKitchenQuantities.get(dishId) || 0) +
                    Number(kitchenItem.quantity || 0)
                );
            }

            hasNewKitchenItems = calculated.items.some((item) => {
                const dishId = String(item.dish);

                return Number(item.quantity) >
                    (previousKitchenQuantities.get(dishId) || 0);
            });

            reconcileKitchenItems(order, calculated.items);

            order.items = calculated.items;
            order.subtotal = calculated.subtotal;
            order.gstAmount = calculated.gstAmount;
            order.totalAmount = calculated.totalAmount;

            syncOrderStatusFromKitchenItems(order);

            await order.save({ session: mongoSession });

            updatedOrder = order;
        });

        if (hasNewKitchenItems) {
            await sendNotification({
                restaurantId,
                recipients: ["Kitchen"],
                title: "Order Updated",
                message: `New items have been added to order ${updatedOrder.orderId}.`,
                type: "New Order",
                relatedId: updatedOrder._id
            });
        }

        const populatedOrder = await getPopulatedOrder(
            updatedOrder._id,
            restaurantId
        );

        res.status(200).json({
            success: true,
            message: "Order updated successfully.",
            order: populatedOrder
        });
    } finally {
        await mongoSession.endSession();
    }
});

// Cancel order
export const cancelOrder = asyncHandler(async (req, res) => {
    const restaurantId = getRestaurantId(req);
    const mongoSession = await mongoose.startSession();

    let cancelledOrder;

    try {
        await mongoSession.withTransaction(async () => {
            const order = await Order.findOne({
                _id: req.params.id,
                restaurant: restaurantId
            }).session(mongoSession);

            if (!order) {
                const error = new Error("Order not found.");
                error.statusCode = 404;
                throw error;
            }

            checkOrderAccess(order, req.user, restaurantId);
            await checkOrderEditable(order, mongoSession, restaurantId);

            order.status = "Cancelled";

            await order.save({ session: mongoSession });

            if (order.orderType === "Dine-in" && order.table) {
                await releaseTableIfNoActiveOrders(
                    order.table,
                    mongoSession,
                    restaurantId
                );
            }

            cancelledOrder = order;
        });

        await notifyOrder(
            restaurantId,
            "Order Cancelled",
            `Order ${cancelledOrder.orderId} has been cancelled.`,
            cancelledOrder._id
        );

        const populatedOrder = await getPopulatedOrder(
            cancelledOrder._id,
            restaurantId
        );

        res.status(200).json({
            success: true,
            message: "Order cancelled successfully.",
            order: populatedOrder
        });
    } finally {
        await mongoSession.endSession();
    }
});

// Update order status
export const updateOrderStatus = asyncHandler(async (req, res) => {
    const restaurantId = getRestaurantId(req);
    const { status } = req.body;

    const allowedTransitions = {
        Pending: ["Preparing"],
        Preparing: ["Ready"],
        Ready: ["Completed"]
    };

    if (!["Preparing", "Ready", "Completed"].includes(status)) {
        res.status(400);
        throw new Error("Invalid order status.");
    }

    const mongoSession = await mongoose.startSession();

    let updatedOrder;
    let inventoryChanges = [];

    try {
        await mongoSession.withTransaction(async () => {
            const order = await Order.findOne({
                _id: req.params.id,
                restaurant: restaurantId
            }).session(mongoSession);

            if (!order) {
                const error = new Error("Order not found.");
                error.statusCode = 404;
                throw error;
            }

            checkOrderAccess(order, req.user, restaurantId);

            if (!allowedTransitions[order.status]?.includes(status)) {
                const error = new Error(
                    `Cannot change order status from ${order.status} to ${status}.`
                );
                error.statusCode = 400;
                throw error;
            }

            if (status === "Completed") {
                inventoryChanges = await deductRecipeInventory(
                    order,
                    restaurantId,
                    req.user._id,
                    mongoSession
                );
            }

            order.status = status;

            await order.save({ session: mongoSession });

            updatedOrder = order;
        });

        if (status === "Completed") {
            await processCompletedOrderInventory(
                restaurantId,
                inventoryChanges
            );
        }

        await notifyOrder(
            restaurantId,
            "Order Status Updated",
            `Order ${updatedOrder.orderId} is now ${updatedOrder.status}.`,
            updatedOrder._id
        );

        const populatedOrder = await getPopulatedOrder(
            updatedOrder._id,
            restaurantId
        );

        res.status(200).json({
            success: true,
            message: "Order status updated successfully.",
            order: populatedOrder
        });
    } finally {
        await mongoSession.endSession();
    }
});

// Update kitchen item status
export const updateKitchenItemStatus = asyncHandler(async (req, res) => {
    const restaurantId = getRestaurantId(req);
    const { itemId } = req.params;
    const { status } = req.body;

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        res.status(400);
        throw new Error("Invalid order ID.");
    }

    if (!mongoose.Types.ObjectId.isValid(itemId)) {
        res.status(400);
        throw new Error("Invalid kitchen item ID.");
    }

    const allowedTransitions = {
        Pending: ["Preparing"],
        Preparing: ["Ready"]
    };

    if (!["Preparing", "Ready"].includes(status)) {
        res.status(400);
        throw new Error("Invalid kitchen item status.");
    }

    const mongoSession = await mongoose.startSession();

    let updatedOrder;
    let updatedItemName;

    try {
        await mongoSession.withTransaction(async () => {
            const order = await Order.findOne({
                _id: req.params.id,
                restaurant: restaurantId
            }).session(mongoSession);

            if (!order) {
                const error = new Error("Order not found.");
                error.statusCode = 404;
                throw error;
            }

            checkOrderAccess(order, req.user, restaurantId);

            if (["Cancelled", "Completed"].includes(order.status)) {
                const error = new Error(
                    "Cancelled or completed orders cannot be updated."
                );
                error.statusCode = 400;
                throw error;
            }

            const kitchenItem = order.kitchenItems.id(itemId);

            if (!kitchenItem) {
                const error = new Error("Kitchen item not found.");
                error.statusCode = 404;
                throw error;
            }

            if (!allowedTransitions[kitchenItem.status]?.includes(status)) {
                const error = new Error(
                    `Cannot change kitchen item status from ${kitchenItem.status} to ${status}.`
                );
                error.statusCode = 400;
                throw error;
            }

            kitchenItem.status = status;

            if (status === "Ready") {
                kitchenItem.readyAt = new Date();
            }

            updatedItemName = kitchenItem.name;

            const syncedStatus = syncOrderStatusFromKitchenItems(order);

            if (order.orderType === "Online") {
                if (syncedStatus === "Preparing") {
                    order.onlineOrderStatus = "Preparing";
                } else if (syncedStatus === "Ready") {
                    order.onlineOrderStatus = "Ready";
                }
            }

            order.markModified("kitchenItems");
            order.markModified("status");
            order.markModified("onlineOrderStatus");

            await order.save({ session: mongoSession });

            if (
                syncedStatus &&
                !["Completed", "Cancelled"].includes(order.status)
            ) {
                await Order.updateOne(
                    {
                        _id: order._id,
                        restaurant: restaurantId
                    },
                    { $set: { status: syncedStatus } },
                    { session: mongoSession }
                );
            }

            updatedOrder = order;
        });

        if (status === "Ready") {
            await sendNotification({
                restaurantId,
                recipients: ["Employee", "Manager"],
                title: "Order Item Ready",
                message: `${updatedItemName} is ready for order ${updatedOrder.orderId}.`,
                type: "Order Status",
                relatedId: updatedOrder._id
            });
        }

        const populatedOrder = await getPopulatedOrder(
            updatedOrder._id,
            restaurantId
        );

        res.status(200).json({
            success: true,
            message: `Kitchen item marked as ${status}. Order status is now ${populatedOrder.status}.`,
            order: populatedOrder
        });
    } finally {
        await mongoSession.endSession();
    }
});
