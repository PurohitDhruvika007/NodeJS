
import asyncHandler from "express-async-handler";
import crypto from "crypto";

import Order from "../models/Order.js";
import Dish from "../models/Dish.js";
import Table from "../models/Table.js";
import User from "../models/User.js";
import Notification from "../models/Notification.js";

import {
    notifyEmployees,
    notifyManagers
} from "../services/notificationService.js";

const roundAmount = (amount) => {
    return Math.round((amount + Number.EPSILON) * 100) / 100;
};

const generateOrderId = () => {
    return `PUB-${Date.now()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
};

const notifyKitchen = async (order) => {
    const kitchenUsers = await User.find({
        role: "Kitchen",
        isActive: true
    }).select("_id");

    if (!kitchenUsers.length) {
        return;
    }

    await Notification.insertMany(
        kitchenUsers.map((user) => ({
            recipient: user._id,
            title: "New Public Order",
            message: `Public order ${order.orderId} has been accepted and is ready for preparation.`,
            type: "New Order",
            relatedId: order._id
        }))
    );
};

export const createPublicOrder = asyncHandler(async (req, res) => {
    const {
        orderType,
        customerName,
        customerPhone,
        customerCount,
        tableId,
        items
    } = req.body;

    if (!["Dine-in", "Takeaway"].includes(orderType)) {
        return res.status(400).json({
            success: false,
            message: "Invalid order type."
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

    // Support both frontend dishId and backend dish fields.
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

        const order = await Order.create({
            orderId: generateOrderId(),
            employee: null,
            table: reservedTable?._id || null,
            orderType,
            isPublicOrder: true,
            acceptedAt: null,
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

        await Promise.allSettled([
            notifyEmployees({
                title: "New Public Order",
                message: `A new ${orderType} order ${order.orderId} is waiting for an employee.`,
                type: "New Order",
                relatedId: order._id
            }),
            notifyManagers({
                title: "New Public Order",
                message: `A new ${orderType} order ${order.orderId} has been placed.`,
                type: "New Order",
                relatedId: order._id
            })
        ]);

        return res.status(201).json({
            success: true,
            message: "Your order has been placed successfully. Please wait for an employee to accept it.",
            order: {
                _id: order._id,
                orderId: order.orderId,
                orderType: order.orderType,
                customerName: order.customerName,
                customerCount: order.customerCount,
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

export const getPublicOrderQueue = asyncHandler(async (req, res) => {
    const orders = await Order.find({
        isPublicOrder: true,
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

export const acceptPublicOrder = asyncHandler(async (req, res) => {
    const order = await Order.findOneAndUpdate(
        {
            _id: req.params.id,
            isPublicOrder: true,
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

        order.kitchenItems = order.items.map((item) => ({
            dish: item.dish,
            name: item.name,
            quantity: item.quantity,
            status: "Pending",
            createdAt: new Date(),
            readyAt: null
        }));

        await order.save();
    } catch (error) {
        await Order.updateOne(
            {
                _id: order._id,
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
            title: "Public Order Accepted",
            message: `Employee accepted public order ${order.orderId}.`,
            type: "Order Status",
            relatedId: order._id
        })
    ]);

    const populatedOrder = await Order.findById(order._id)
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
