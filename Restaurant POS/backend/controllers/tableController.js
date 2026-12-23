
import asyncHandler from "express-async-handler";
import mongoose from "mongoose";

import Table from "../models/Table.js";
import Order from "../models/Order.js";
import WaitingList from "../models/WaitingList.js";
import { createNotification } from "../services/notificationService.js";

// --------------------------------------------------
// RESTAURANT ID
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
// CHECK ACTIVE ORDERS
// --------------------------------------------------

const hasActiveOrders = async (tableId, restaurantId) => {
    return Order.exists({
        table: tableId,
        restaurant: restaurantId,
        status: { $ne: "Cancelled" },
        $or: [
            { status: { $ne: "Completed" } },
            { paymentStatus: { $ne: "Paid" } }
        ]
    });
};

// --------------------------------------------------
// ASSIGN WAITING CUSTOMER
// --------------------------------------------------

const assignWaitingCustomer = async (table, restaurantId) => {
    const nextCustomer = await WaitingList.findOne({
        restaurant: restaurantId,
        status: "Waiting",
        customerCount: { $lte: table.capacity }
    }).sort({
        queuePosition: 1,
        createdAt: 1
    });

    if (!nextCustomer) return null;

    const calledCustomer = await WaitingList.findOneAndUpdate(
        {
            _id: nextCustomer._id,
            restaurant: restaurantId,
            status: "Waiting",
            customerCount: { $lte: table.capacity }
        },
        {
            $set: {
                status: "Called",
                table: table._id
            }
        },
        {
            new: true,
            runValidators: true
        }
    );

    if (!calledCustomer) return null;

    const reservedTable = await Table.findOneAndUpdate(
        {
            _id: table._id,
            restaurant: restaurantId,
            status: "Available",
            isActive: true
        },
        {
            $set: { status: "Reserved" }
        },
        { new: true }
    );

    if (!reservedTable) {
        await WaitingList.findOneAndUpdate(
            {
                _id: calledCustomer._id,
                restaurant: restaurantId
            },
            {
                $set: { status: "Waiting" },
                $unset: { table: 1 }
            }
        );

        return null;
    }

    if (calledCustomer.addedBy) {
        try {
            await createNotification({
                restaurantId,
                recipient: calledCustomer.addedBy,
                title: "Waiting Customer Called",
                message: `${calledCustomer.customerName} (Token ${calledCustomer.tokenNumber}) can now be seated at Table ${table.tableNumber}.`,
                type: "Waiting List",
                relatedId: calledCustomer._id
            });
        } catch (error) {
            console.error(
                "Waiting-list notification failed:",
                error.message
            );
        }
    }

    return calledCustomer;
};

// --------------------------------------------------
// CREATE TABLE
// --------------------------------------------------

export const createTable = asyncHandler(async (req, res) => {
    const restaurantId = getRestaurantId(req);

    const { tableNumber, name, capacity, section } = req.body;

    if (!tableNumber || capacity === undefined) {
        res.status(400);
        throw new Error("Table number and capacity are required");
    }

    const numericCapacity = Number(capacity);

    if (!Number.isInteger(numericCapacity) || numericCapacity < 1) {
        res.status(400);
        throw new Error("Capacity must be a positive whole number");
    }

    const existingTable = await Table.findOne({
        restaurant: restaurantId,
        tableNumber: tableNumber.trim()
    });

    if (existingTable) {
        res.status(400);
        throw new Error("Table number already exists");
    }

    const table = await Table.create({
        restaurant: restaurantId,
        tableNumber: tableNumber.trim(),
        name,
        capacity: numericCapacity,
        section
    });

    res.status(201).json({
        success: true,
        message: "Table created successfully",
        table
    });
});

// --------------------------------------------------
// GET TABLES
// --------------------------------------------------

export const getTables = asyncHandler(async (req, res) => {
    const restaurantId = getRestaurantId(req);
    const { status, section } = req.query;

    const filter = {
        restaurant: restaurantId,
        isActive: true
    };

    if (status) filter.status = status;
    if (section) filter.section = section;

    const tables = await Table.find(filter).sort({
        tableNumber: 1
    });

    res.status(200).json({
        success: true,
        count: tables.length,
        tables
    });
});

// --------------------------------------------------
// GET TABLE BY ID
// --------------------------------------------------

export const getTableById = asyncHandler(async (req, res) => {
    const restaurantId = getRestaurantId(req);

    const table = await Table.findOne({
        _id: req.params.id,
        restaurant: restaurantId,
        isActive: true
    });

    if (!table) {
        res.status(404);
        throw new Error("Table not found");
    }

    res.status(200).json({
        success: true,
        table
    });
});

// --------------------------------------------------
// UPDATE TABLE
// --------------------------------------------------

export const updateTable = asyncHandler(async (req, res) => {
    const restaurantId = getRestaurantId(req);

    const table = await Table.findOne({
        _id: req.params.id,
        restaurant: restaurantId,
        isActive: true
    });

    if (!table) {
        res.status(404);
        throw new Error("Table not found");
    }

    const { tableNumber, name, capacity, section } = req.body;

    if (tableNumber !== undefined) {
        const normalizedNumber = tableNumber.trim();

        if (!normalizedNumber) {
            res.status(400);
            throw new Error("Table number is required");
        }

        const duplicate = await Table.findOne({
            restaurant: restaurantId,
            tableNumber: normalizedNumber,
            _id: { $ne: table._id }
        });

        if (duplicate) {
            res.status(400);
            throw new Error("Table number already exists");
        }

        table.tableNumber = normalizedNumber;
    }

    if (capacity !== undefined) {
        const numericCapacity = Number(capacity);

        if (!Number.isInteger(numericCapacity) || numericCapacity < 1) {
            res.status(400);
            throw new Error("Capacity must be a positive whole number");
        }

        if (await hasActiveOrders(table._id, restaurantId)) {
            res.status(400);
            throw new Error(
                "Cannot change capacity while this table has an active order"
            );
        }

        const assignedCustomer = await WaitingList.exists({
            restaurant: restaurantId,
            status: "Called",
            table: table._id
        });

        if (assignedCustomer) {
            res.status(400);
            throw new Error(
                "Cannot change capacity while a waiting-list customer is assigned to this table"
            );
        }

        table.capacity = numericCapacity;
    }

    if (name !== undefined) table.name = name.trim();
    if (section !== undefined) table.section = section.trim();

    await table.save();

    res.status(200).json({
        success: true,
        message: "Table updated successfully",
        table
    });
});

// --------------------------------------------------
// UPDATE TABLE STATUS
// --------------------------------------------------

export const updateTableStatus = asyncHandler(async (req, res) => {
    const restaurantId = getRestaurantId(req);
    const { status } = req.body;

    const allowedStatuses = [
        "Available",
        "Reserved",
        "Occupied",
        "Cleaning"
    ];

    if (!allowedStatuses.includes(status)) {
        res.status(400);
        throw new Error("Invalid table status");
    }

    const isManager = req.user.role === "Manager";

    if (!isManager && !["Available", "Cleaning"].includes(status)) {
        res.status(403);
        throw new Error(
            "Employees can only mark tables as Available or Cleaning"
        );
    }

    const table = await Table.findOne({
        _id: req.params.id,
        restaurant: restaurantId,
        isActive: true
    });

    if (!table) {
        res.status(404);
        throw new Error("Table not found");
    }

    if (status === "Available" || status === "Cleaning") {
        if (await hasActiveOrders(table._id, restaurantId)) {
            res.status(400);
            throw new Error(
                "This table has an active unpaid order and cannot be changed to this status"
            );
        }

        const assignedCustomer = await WaitingList.exists({
            restaurant: restaurantId,
            status: "Called",
            table: table._id
        });

        if (assignedCustomer) {
            res.status(400);
            throw new Error(
                "This table is reserved for a waiting-list customer. Seat or cancel that customer first."
            );
        }
    }

    if (status === "Reserved") {
        res.status(400);
        throw new Error(
            "Tables are reserved automatically when a waiting-list customer is assigned"
        );
    }

    const previousStatus = table.status;

    table.status = status;
    await table.save();

    let waitingCustomerCalled = null;

    if (status === "Available" && previousStatus !== "Available") {
        waitingCustomerCalled = await assignWaitingCustomer(
            table,
            restaurantId
        );
    }

    const updatedTable = await Table.findOne({
        _id: table._id,
        restaurant: restaurantId
    });

    res.status(200).json({
        success: true,
        message: "Table status updated successfully",
        table: updatedTable,
        waitingCustomerCalled
    });
});

// --------------------------------------------------
// DELETE TABLE
// --------------------------------------------------

export const deleteTable = asyncHandler(async (req, res) => {
    const restaurantId = getRestaurantId(req);

    const table = await Table.findOne({
        _id: req.params.id,
        restaurant: restaurantId,
        isActive: true
    });

    if (!table) {
        res.status(404);
        throw new Error("Table not found");
    }

    if (table.status !== "Available") {
        res.status(400);
        throw new Error("Only available tables can be deleted");
    }

    if (await hasActiveOrders(table._id, restaurantId)) {
        res.status(400);
        throw new Error("Cannot delete a table with an active order");
    }

    const assignedCustomer = await WaitingList.exists({
        restaurant: restaurantId,
        status: "Called",
        table: table._id
    });

    if (assignedCustomer) {
        res.status(400);
        throw new Error(
            "Cannot delete a table assigned to a waiting-list customer"
        );
    }

    table.isActive = false;
    await table.save();

    res.status(200).json({
        success: true,
        message: "Table deactivated successfully"
    });
});
