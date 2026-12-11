
import asyncHandler from "express-async-handler";
import Table from "../models/Table.js";
import WaitingList from "../models/WaitingList.js";
import { createNotification } from "../services/notificationService.js";

export const createTable = asyncHandler(async (req, res) => {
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

    const existingTable = await Table.findOne({ tableNumber });

    if (existingTable) {
        res.status(400);
        throw new Error("Table number already exists");
    }

    const table = await Table.create({
        tableNumber,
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

export const getTables = asyncHandler(async (req, res) => {
    const { status, section } = req.query;

    const filter = { isActive: true };

    if (status) filter.status = status;
    if (section) filter.section = section;

    const tables = await Table.find(filter)
        .populate("currentSession")
        .sort({ tableNumber: 1 });

    res.status(200).json({
        success: true,
        count: tables.length,
        tables
    });
});

export const getTableById = asyncHandler(async (req, res) => {
    const table = await Table.findOne({
        _id: req.params.id,
        isActive: true
    }).populate("currentSession");

    if (!table) {
        res.status(404);
        throw new Error("Table not found");
    }

    res.status(200).json({
        success: true,
        table
    });
});

export const updateTable = asyncHandler(async (req, res) => {
    const table = await Table.findOne({
        _id: req.params.id,
        isActive: true
    });

    if (!table) {
        res.status(404);
        throw new Error("Table not found");
    }

    const { tableNumber, name, capacity, section } = req.body;

    if (tableNumber !== undefined) {
        const duplicate = await Table.findOne({
            tableNumber,
            _id: { $ne: table._id }
        });

        if (duplicate) {
            res.status(400);
            throw new Error("Table number already exists");
        }

        table.tableNumber = tableNumber;
    }

    if (capacity !== undefined) {
        const numericCapacity = Number(capacity);

        if (!Number.isInteger(numericCapacity) || numericCapacity < 1) {
            res.status(400);
            throw new Error("Capacity must be a positive whole number");
        }

        if (table.currentSession) {
            res.status(400);
            throw new Error(
                "Cannot change table capacity during an active dining session"
            );
        }

        if (
            await WaitingList.exists({
                status: "Called",
                table: table._id
            })
        ) {
            res.status(400);
            throw new Error(
                "Cannot change table capacity while a waiting-list customer is assigned to this table"
            );
        }

        table.capacity = numericCapacity;
    }

    if (name !== undefined) table.name = name;
    if (section !== undefined) table.section = section;

    await table.save();

    res.status(200).json({
        success: true,
        message: "Table updated successfully",
        table
    });
});

export const updateTableStatus = asyncHandler(async (req, res) => {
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
            "Employees cannot manually reserve or occupy tables"
        );
    }

    const table = await Table.findOne({
        _id: req.params.id,
        isActive: true
    });

    if (!table) {
        res.status(404);
        throw new Error("Table not found");
    }

    if (status === "Occupied" && !table.currentSession) {
        res.status(400);
        throw new Error(
            "Open a dining session before occupying this table"
        );
    }

    if (status === "Available" && table.currentSession) {
        res.status(400);
        throw new Error(
            "Close the active dining session before making this table available"
        );
    }

    if (status === "Reserved" && table.currentSession) {
        res.status(400);
        throw new Error(
            "A table with an active dining session cannot be reserved"
        );
    }

    // Protect tables assigned to called waiting-list customers.
    if (["Available", "Cleaning"].includes(status)) {
        const assignedCustomer = await WaitingList.findOne({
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

    const previousStatus = table.status;

    table.status = status;
    await table.save();

    let waitingCustomerCalled = null;

    if (status === "Available" && previousStatus !== "Available") {
        const nextCustomer = await WaitingList.findOne({
            status: "Waiting",
            customerCount: { $lte: table.capacity }
        }).sort({
            queuePosition: 1,
            createdAt: 1
        });

        if (nextCustomer) {
            const calledCustomer = await WaitingList.findOneAndUpdate(
                {
                    _id: nextCustomer._id,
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

            if (calledCustomer) {
                const reservedTable = await Table.findOneAndUpdate(
                    {
                        _id: table._id,
                        status: "Available",
                        currentSession: null
                    },
                    {
                        $set: { status: "Reserved" }
                    },
                    {
                        new: true
                    }
                );

                if (!reservedTable) {
                    await WaitingList.findByIdAndUpdate(
                        calledCustomer._id,
                        {
                            $set: { status: "Waiting" },
                            $unset: { table: 1 }
                        }
                    );
                } else {
                    waitingCustomerCalled = calledCustomer;

                    if (calledCustomer.addedBy) {
                        try {
                            await createNotification({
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
                }
            }
        }
    }

    res.status(200).json({
        success: true,
        message: "Table status updated successfully",
        table: await Table.findById(table._id),
        waitingCustomerCalled
    });
});

export const deleteTable = asyncHandler(async (req, res) => {
    const table = await Table.findOne({
        _id: req.params.id,
        isActive: true
    });

    if (!table) {
        res.status(404);
        throw new Error("Table not found");
    }

    if (table.status !== "Available" || table.currentSession) {
        res.status(400);
        throw new Error(
            "Only available tables without an active session can be deleted"
        );
    }

    const assignedCustomer = await WaitingList.findOne({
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
