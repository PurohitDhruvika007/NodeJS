import asyncHandler from "express-async-handler";
import crypto from "crypto";
import mongoose from "mongoose";

import Order from "../models/Order.js";
import Dish from "../models/Dish.js";
import Table from "../models/Table.js";
import User from "../models/User.js";
import Notification from "../models/Notification.js";

import {
    notifyEmployees,
    notifyManagers
} from "../services/notificationService.js";

import syncCustomerFromOrder from "../services/customerService.js";

// --------------------------------------------------
// RESTAURANT HELPERS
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

const getPublicRestaurantId = (req) => {
    const restaurantId =
        req.restaurant?._id ||
        req.restaurant;

    if (
        !restaurantId ||
        !mongoose.Types.ObjectId.isValid(restaurantId)
    ) {
        const error = new Error(
            "Restaurant could not be identified."
        );
        error.statusCode = 400;
        throw error;
    }

    return restaurantId;
};

const roundAmount = (amount) => {
    return Math.round((amount + Number.EPSILON) * 100) / 100;
};

const generateOrderId = () => {
    return `PUB-${Date.now()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
};

// --------------------------------------------------
// KITCHEN NOTIFICATION
// --------------------------------------------------

const notifyKitchen = async (order) => {
    const restaurantId = order.restaurant;

    const kitchenUsers = await User.find({
        restaurant: restaurantId,
        role: "Kitchen",
        isActive: true
    }).select("_id");

    if (!kitchenUsers.length) return;

    await Notification.insertMany(
        kitchenUsers.map((user) => ({
            restaurant: restaurantId,
            recipient: user._id,
            title: "New Online Order",
            message: `Order ${order.orderId} has been accepted and is ready for preparation.`,
            type: "New Order",
            relatedId: order._id
        }))
    );
};

// --------------------------------------------------
// KITCHEN ITEMS
// --------------------------------------------------

const createKitchenItems = (order) => {
    order.kitchenItems = order.items.map((item) => ({
        dish: item.dish,
        name: item.name,
        quantity: item.quantity,
        status: "Pending",
        createdAt: new Date(),
        readyAt: null
    }));
};

// --------------------------------------------------
// CREATE PUBLIC ORDER
// --------------------------------------------------

export const createPublicOrder = asyncHandler(async (req, res) => {
    const restaurantId = getPublicRestaurantId(req);

    const {
        orderType,
        orderSource = "Direct",
        customerName,
        customerPhone,
        customerCount,
        tableId,
        deliveryAddress,
        deliveryInstructions,
        paymentMethod = "",
        items
    } = req.body;

    if (!["Dine-in", "Takeaway", "Online"].includes(orderType)) {
        return res.status(400).json({
            success: false,
            message: "Invalid order type."
        });
    }

    if (!["Direct", "Zomato", "Swiggy"].includes(orderSource)) {
        return res.status(400).json({
            success: false,
            message: "Invalid order source."
        });
    }

    if (
        !customerName ||
        customerName.trim().length < 2 ||
        customerName.trim().length > 100
    ) {
        return res.status(400).json({
            success: false,
            message: "Enter a valid customer name."
        });
    }

    if (!/^[0-9]{10}$/.test(String(customerPhone || ""))) {
        return res.status(400).json({
            success: false,
            message: "Enter a valid 10-digit mobile number."
        });
    }

    if (!Array.isArray(items) || items.length === 0) {
        return res.status(400).json({
            success: false,
            message: "Please add at least one dish."
        });
    }

    if (
        orderType === "Online" &&
        (!deliveryAddress || deliveryAddress.trim().length < 5)
    ) {
        return res.status(400).json({
            success: false,
            message: "Enter a valid delivery address."
        });
    }

    if (
        orderType === "Online" &&
        !["", "Cash", "Online", "UPI", "Card"].includes(paymentMethod)
    ) {
        return res.status(400).json({
            success: false,
            message: "Invalid payment method."
        });
    }

    const normalizedItems = items.map((item) => ({
        dish: item.dish || item.dishId,
        quantity: item.quantity
    }));

    let table = null;

    if (orderType === "Dine-in") {
        const count = Number(customerCount);

        if (!Number.isInteger(count) || count < 1) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid customer count."
            });
        }

        if (!tableId) {
            return res.status(400).json({
                success: false,
                message: "Please select a table."
            });
        }

        table = await Table.findOne({
            _id: tableId,
            restaurant: restaurantId,
            isActive: true,
            status: "Available"
        });

        if (!table) {
            return res.status(400).json({
                success: false,
                message: "Selected table is no longer available. Please select another table."
            });
        }

        if (count > table.capacity) {
            return res.status(400).json({
                success: false,
                message: `This table has a capacity of ${table.capacity} people. Please select a suitable table.`
            });
        }
    }

    const dishIds = normalizedItems.map((item) => item.dish);
    const uniqueDishIds = [...new Set(dishIds.map(String))];

    if (uniqueDishIds.length !== dishIds.length) {
        return res.status(400).json({
            success: false,
            message: "Duplicate dishes are not allowed. Update the quantity instead."
        });
    }

    const dishes = await Dish.find({
        _id: { $in: dishIds },
        restaurant: restaurantId,
        isAvailable: true
    });

    if (dishes.length !== uniqueDishIds.length) {
        return res.status(400).json({
            success: false,
            message: "One or more selected dishes are unavailable. Please refresh the menu."
        });
    }

    const dishMap = new Map(
        dishes.map((dish) => [String(dish._id), dish])
    );

    let subtotal = 0;
    let gstAmount = 0;

    const orderItems = [];

    for (const item of normalizedItems) {
        const dish = dishMap.get(String(item.dish));
        const quantity = Number(item.quantity);

        if (
            !dish ||
            !Number.isInteger(quantity) ||
            quantity < 1 ||
            quantity > 100
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid dish or quantity."
            });
        }

        const itemSubtotal = roundAmount(dish.price * quantity);
        const itemGst = roundAmount(
            (itemSubtotal * dish.gstRate) / 100
        );

        subtotal += itemSubtotal;
        gstAmount += itemGst;

        orderItems.push({
            dish: dish._id,
            name: dish.name,
            quantity,
            price: dish.price,
            gstRate: dish.gstRate,
            costPrice: dish.costPrice || 0,
            subtotal: itemSubtotal,
            gstAmount: itemGst
        });
    }

    subtotal = roundAmount(subtotal);
    gstAmount = roundAmount(gstAmount);

    const totalAmount = roundAmount(subtotal + gstAmount);

    let reservedTable = null;

    try {
        if (orderType === "Dine-in") {
            reservedTable = await Table.findOneAndUpdate(
                {
                    _id: table._id,
                    restaurant: restaurantId,
                    isActive: true,
                    status: "Available",
                    capacity: { $gte: Number(customerCount) }
                },
                {
                    $set: { status: "Reserved" }
                },
                { new: true }
            );

            if (!reservedTable) {
                return res.status(409).json({
                    success: false,
                    message: "This table was just reserved by someone else. Please select another table."
                });
            }
        }

        const isOnlineOrder = orderType === "Online";

        const order = await Order.create({
            restaurant: restaurantId,
            orderId: generateOrderId(),
            employee: null,
            table: reservedTable?._id || null,
            orderType,
            orderSource: isOnlineOrder ? orderSource : "POS",
            isPublicOrder: true,

            onlineOrderStatus: isOnlineOrder ? "New" : "Not Applicable",

            deliveryAddress: isOnlineOrder
                ? deliveryAddress.trim()
                : "",

            deliveryInstructions: isOnlineOrder
                ? String(deliveryInstructions || "").trim()
                : "",

            paymentMethod: isOnlineOrder ? paymentMethod : "",

            acceptedAt: null,
            rejectedAt: null,
            pickedUpAt: null,
            deliveredAt: null,

            customerName: customerName.trim(),
            customerPhone: String(customerPhone),
            customerCount: orderType === "Dine-in"
                ? Number(customerCount)
                : 1,

            items: orderItems,
            kitchenItems: [],
            subtotal,
            gstAmount,
            totalAmount,
            amountPaid: 0,
            status: "Pending",
            paymentStatus: "Unpaid"
        });

        // --------------------------------------------------
        // CUSTOMER DATABASE SYNC
        // --------------------------------------------------

        try {
            await syncCustomerFromOrder(order);
        } catch (error) {
            console.error(
                "Public order customer sync error:",
                error.message
            );
        }

        // --------------------------------------------------
        // ORDER NOTIFICATIONS
        // --------------------------------------------------

        if (isOnlineOrder) {
            await notifyManagers({
                restaurantId,
                title: "New Online Order",
                message: `New ${orderSource} online order ${order.orderId} has been placed.`,
                type: "New Order",
                relatedId: order._id
            });
        } else {
            await Promise.allSettled([
                notifyEmployees({
                    restaurantId,
                    title: "New Public Order",
                    message: `A new ${orderType} order ${order.orderId} is waiting for an employee.`,
                    type: "New Order",
                    relatedId: order._id
                }),
                notifyManagers({
                    restaurantId,
                    title: "New Public Order",
                    message: `A new ${orderType} order ${order.orderId} has been placed.`,
                    type: "New Order",
                    relatedId: order._id
                })
            ]);
        }

        return res.status(201).json({
            success: true,
            message: isOnlineOrder
                ? "Your online order has been placed successfully. Waiting for manager confirmation."
                : "Your order has been placed successfully. Please wait for an employee to accept it.",
            order: {
                _id: order._id,
                orderId: order.orderId,
                orderType: order.orderType,
                orderSource: order.orderSource,
                onlineOrderStatus: order.onlineOrderStatus,
                customerName: order.customerName,
                customerPhone: order.customerPhone,
                customerCount: order.customerCount,
                deliveryAddress: order.deliveryAddress,
                deliveryInstructions: order.deliveryInstructions,
                paymentMethod: order.paymentMethod,
                table: order.table,
                items: order.items,
                subtotal: order.subtotal,
                gstAmount: order.gstAmount,
                totalAmount: order.totalAmount,
                status: order.status,
                paymentStatus: order.paymentStatus
            }
        });
    } catch (error) {
        if (reservedTable) {
            await Table.updateOne(
                {
                    _id: reservedTable._id,
                    restaurant: restaurantId,
                    status: "Reserved"
                },
                {
                    $set: { status: "Available" }
                }
            ).catch(() => { });
        }

        throw error;
    }
});

// --------------------------------------------------
// GET PUBLIC ORDER QUEUE
// --------------------------------------------------

export const getPublicOrderQueue = asyncHandler(async (req, res) => {
    const restaurantId = getRestaurantId(req);

    const orders = await Order.find({
        restaurant: restaurantId,
        isPublicOrder: true,
        orderType: { $in: ["Dine-in", "Takeaway"] },
        employee: null,
        status: "Pending",
        paymentStatus: "Unpaid"
    })
        .populate("table", "tableNumber name capacity section")
        .populate("items.dish", "name image")
        .sort({ createdAt: 1 })
        .lean();

    return res.status(200).json({
        success: true,
        count: orders.length,
        orders
    });
});

// --------------------------------------------------
// ACCEPT PUBLIC ORDER
// --------------------------------------------------

export const acceptPublicOrder = asyncHandler(async (req, res) => {
    const restaurantId = getRestaurantId(req);

    const order = await Order.findOneAndUpdate(
        {
            _id: req.params.id,
            restaurant: restaurantId,
            isPublicOrder: true,
            orderType: { $in: ["Dine-in", "Takeaway"] },
            employee: null,
            status: "Pending",
            paymentStatus: "Unpaid"
        },
        {
            $set: {
                employee: req.user._id,
                acceptedAt: new Date()
            }
        },
        {
            new: true,
            runValidators: true
        }
    );

    if (!order) {
        return res.status(409).json({
            success: false,
            message: "This order has already been accepted or is no longer available."
        });
    }

    try {
        if (order.orderType === "Dine-in" && order.table) {
            const occupiedTable = await Table.findOneAndUpdate(
                {
                    _id: order.table,
                    restaurant: restaurantId,
                    status: "Reserved"
                },
                {
                    $set: { status: "Occupied" }
                },
                { new: true }
            );

            if (!occupiedTable) {
                await Order.updateOne(
                    {
                        _id: order._id,
                        restaurant: restaurantId,
                        employee: req.user._id,
                        acceptedAt: order.acceptedAt
                    },
                    {
                        $set: {
                            employee: null,
                            acceptedAt: null
                        }
                    }
                );

                return res.status(409).json({
                    success: false,
                    message: "The reserved table is no longer available. Please contact the manager."
                });
            }
        }

        createKitchenItems(order);
        await order.save();
    } catch (error) {
        await Order.updateOne(
            {
                _id: order._id,
                restaurant: restaurantId,
                employee: req.user._id,
                acceptedAt: order.acceptedAt
            },
            {
                $set: {
                    employee: null,
                    acceptedAt: null
                }
            }
        ).catch(() => { });

        throw error;
    }

    await Promise.allSettled([
        notifyKitchen(order),
        notifyManagers({
            restaurantId,
            title: "Public Order Accepted",
            message: `Employee accepted public order ${order.orderId}.`,
            type: "Order Status",
            relatedId: order._id
        })
    ]);

    const populatedOrder = await Order.findOne({
        _id: order._id,
        restaurant: restaurantId
    })
        .populate("employee", "name email")
        .populate("table", "tableNumber name capacity section")
        .populate("items.dish", "name image")
        .populate("kitchenItems.dish", "name image");

    return res.status(200).json({
        success: true,
        message: "Public order accepted successfully.",
        order: populatedOrder
    });
});

// --------------------------------------------------
// GET MANAGER ONLINE ORDERS
// --------------------------------------------------

export const getManagerOnlineOrders = asyncHandler(async (req, res) => {
    const restaurantId = getRestaurantId(req);

    const orders = await Order.find({
        restaurant: restaurantId,
        orderType: "Online",
        isPublicOrder: true
    })
        .populate("items.dish", "name image")
        .populate("kitchenItems.dish", "name image")
        .sort({ createdAt: -1 })
        .lean();

    return res.status(200).json({
        success: true,
        count: orders.length,
        orders
    });
});

// --------------------------------------------------
// ACCEPT MANAGER ONLINE ORDER
// --------------------------------------------------

export const acceptManagerOnlineOrder = asyncHandler(async (req, res) => {
    const restaurantId = getRestaurantId(req);

    const order = await Order.findOneAndUpdate(
        {
            _id: req.params.id,
            restaurant: restaurantId,
            orderType: "Online",
            isPublicOrder: true,
            onlineOrderStatus: "New",
            status: "Pending"
        },
        {
            $set: {
                onlineOrderStatus: "Accepted",
                acceptedAt: new Date(),
                employee: req.user._id
            }
        },
        {
            new: true,
            runValidators: true
        }
    );

    if (!order) {
        return res.status(409).json({
            success: false,
            message: "This online order has already been processed or is unavailable."
        });
    }

    try {
        createKitchenItems(order);
        await order.save();
    } catch (error) {
        await Order.updateOne(
            {
                _id: order._id,
                restaurant: restaurantId,
                onlineOrderStatus: "Accepted"
            },
            {
                $set: {
                    onlineOrderStatus: "New",
                    acceptedAt: null,
                    employee: null
                }
            }
        ).catch(() => { });

        throw error;
    }

    await Promise.allSettled([
        notifyKitchen(order),
        notifyEmployees({
            restaurantId,
            title: "Online Order Accepted",
            message: `Online order ${order.orderId} has been accepted by the manager.`,
            type: "New Order",
            relatedId: order._id
        })
    ]);

    const populatedOrder = await Order.findOne({
        _id: order._id,
        restaurant: restaurantId
    })
        .populate("employee", "name email")
        .populate("items.dish", "name image")
        .populate("kitchenItems.dish", "name image");

    return res.status(200).json({
        success: true,
        message: "Online order accepted and sent to Kitchen.",
        order: populatedOrder
    });
});

// --------------------------------------------------
// REJECT MANAGER ONLINE ORDER
// --------------------------------------------------

export const rejectManagerOnlineOrder = asyncHandler(async (req, res) => {
    const restaurantId = getRestaurantId(req);

    const order = await Order.findOneAndUpdate(
        {
            _id: req.params.id,
            restaurant: restaurantId,
            orderType: "Online",
            isPublicOrder: true,
            onlineOrderStatus: "New",
            status: "Pending"
        },
        {
            $set: {
                onlineOrderStatus: "Rejected",
                rejectedAt: new Date(),
                status: "Cancelled"
            }
        },
        {
            new: true,
            runValidators: true
        }
    );

    if (!order) {
        return res.status(409).json({
            success: false,
            message: "This online order has already been processed or is unavailable."
        });
    }

    await notifyEmployees({
        restaurantId,
        title: "Online Order Rejected",
        message: `Online order ${order.orderId} was rejected by the manager.`,
        type: "Order Status",
        relatedId: order._id
    }).catch(() => { });

    return res.status(200).json({
        success: true,
        message: "Online order rejected successfully.",
        order
    });
});