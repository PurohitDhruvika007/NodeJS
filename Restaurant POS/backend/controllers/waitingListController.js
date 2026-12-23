
import asyncHandler from "express-async-handler";
import mongoose from "mongoose";
import crypto from "crypto";

import WaitingList from "../models/WaitingList.js";
import Table from "../models/Table.js";
import Order from "../models/Order.js";
import { createNotification } from "../services/notificationService.js";

// --------------------------------------------------
// GET RESTAURANT ID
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
// GENERATE TOKEN NUMBER
// --------------------------------------------------

const generateTokenNumber = () => {
    const randomPart = crypto.randomBytes(4).toString("hex").toUpperCase();
    return `WAIT-${Date.now()}-${randomPart}`;
};

// --------------------------------------------------
// NOTIFY CUSTOMER CALLED
// --------------------------------------------------

const notifyCustomerCalled = async (entry, table) => {
    if (!entry.addedBy) return;

    try {
        await createNotification({
            recipient: entry.addedBy,
            title: "Waiting Customer Called",
            message: `${entry.customerName} (Token ${entry.tokenNumber}) can now be seated at Table ${table.tableNumber}.`,
            type: "Waiting List",
            relatedId: entry._id,
            restaurantId: entry.restaurant
        });
    } catch (error) {
        console.error("Waiting-list notification failed:", error.message);
    }
};

// --------------------------------------------------
// ASSIGN NEXT WAITING CUSTOMER
// --------------------------------------------------

const assignNextWaitingCustomer = async (
    table,
    restaurantId,
    session
) => {
    const nextCustomer = await WaitingList.findOne({
        restaurant: restaurantId,
        status: "Waiting",
        customerCount: { $lte: table.capacity }
    })
        .sort({ queuePosition: 1, createdAt: 1 })
        .session(session);

    if (!nextCustomer) return null;

    const reservedTable = await Table.findOneAndUpdate(
        {
            _id: table._id,
            restaurant: restaurantId,
            isActive: true,
            status: "Available"
        },
        {
            $set: { status: "Reserved" }
        },
        {
            new: true,
            session
        }
    );

    if (!reservedTable) return null;

    nextCustomer.status = "Called";
    nextCustomer.table = reservedTable._id;

    await nextCustomer.save({ session });

    return {
        entry: nextCustomer,
        table: reservedTable
    };
};

// --------------------------------------------------
// ADD TO WAITING LIST
// --------------------------------------------------

export const addToWaitingList = asyncHandler(async (req, res) => {
    const restaurantId = getRestaurantId(req);

    const { customerName, customerPhone, customerCount } = req.body;

    if (!customerName?.trim() || !customerPhone?.trim()) {
        res.status(400);
        throw new Error("Customer name and phone are required.");
    }

    const count = Number(customerCount);

    if (!Number.isInteger(count) || count < 1) {
        res.status(400);
        throw new Error("Customer count must be a positive whole number.");
    }

    const suitableTable = await Table.findOne({
        restaurant: restaurantId,
        isActive: true,
        status: "Available",
        capacity: { $gte: count }
    });

    if (suitableTable) {
        res.status(400);
        throw new Error(
            `Table ${suitableTable.tableNumber} is available. Please assign this table instead of adding the customer to the waiting list.`
        );
    }

    const lastEntry = await WaitingList.findOne({
        restaurant: restaurantId,
        status: { $in: ["Waiting", "Called"] }
    }).sort({ queuePosition: -1 });

    const queuePosition = lastEntry
        ? lastEntry.queuePosition + 1
        : 1;

    const entry = await WaitingList.create({
        restaurant: restaurantId,
        tokenNumber: generateTokenNumber(),
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerCount: count,
        queuePosition,
        addedBy: req.user._id
    });

    res.status(201).json({
        success: true,
        message: "Customer added to waiting list successfully.",
        waitingList: entry
    });
});

// --------------------------------------------------
// GET WAITING LIST
// --------------------------------------------------

export const getWaitingList = asyncHandler(async (req, res) => {
    const restaurantId = getRestaurantId(req);

    const waitingList = await WaitingList.find({
        restaurant: restaurantId,
        status: { $in: ["Waiting", "Called"] }
    })
        .populate("addedBy", "name")
        .populate("table", "tableNumber name capacity status")
        .sort({ queuePosition: 1, createdAt: 1 });

    res.status(200).json({
        success: true,
        count: waitingList.length,
        waitingList
    });
});

// --------------------------------------------------
// UPDATE WAITING LIST STATUS
// --------------------------------------------------

export const updateWaitingListStatus = asyncHandler(async (req, res) => {
    const restaurantId = getRestaurantId(req);

    const { status, tableId } = req.body;

    if (!["Called", "Seated", "Cancelled"].includes(status)) {
        res.status(400);
        throw new Error("Invalid waiting-list status.");
    }

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        res.status(400);
        throw new Error("Invalid waiting-list ID.");
    }

    if (tableId && !mongoose.Types.ObjectId.isValid(tableId)) {
        res.status(400);
        throw new Error("Invalid table ID.");
    }

    const dbSession = await mongoose.startSession();

    let updatedEntry;
    let notificationData = null;

    try {
        await dbSession.withTransaction(async () => {
            const entry = await WaitingList.findOne({
                _id: req.params.id,
                restaurant: restaurantId
            }).session(dbSession);

            if (!entry) {
                res.status(404);
                throw new Error("Waiting-list entry not found.");
            }

            if (status === "Called") {
                if (entry.status !== "Waiting") {
                    res.status(400);
                    throw new Error("Only Waiting customers can be called.");
                }

                let table;

                if (tableId) {
                    table = await Table.findOne({
                        _id: tableId,
                        restaurant: restaurantId,
                        isActive: true,
                        status: "Available",
                        capacity: { $gte: entry.customerCount }
                    }).session(dbSession);
                } else {
                    table = await Table.findOne({
                        restaurant: restaurantId,
                        isActive: true,
                        status: "Available",
                        capacity: { $gte: entry.customerCount }
                    })
                        .sort({ capacity: 1, tableNumber: 1 })
                        .session(dbSession);
                }

                if (!table) {
                    res.status(400);
                    throw new Error("No suitable available table found.");
                }

                const reservedTable = await Table.findOneAndUpdate(
                    {
                        _id: table._id,
                        restaurant: restaurantId,
                        isActive: true,
                        status: "Available",
                        capacity: { $gte: entry.customerCount }
                    },
                    {
                        $set: { status: "Reserved" }
                    },
                    {
                        new: true,
                        session: dbSession
                    }
                );

                if (!reservedTable) {
                    res.status(409);
                    throw new Error("The selected table is no longer available.");
                }

                entry.status = "Called";
                entry.table = reservedTable._id;

                notificationData = {
                    entry,
                    table: reservedTable
                };
            }

            if (status === "Seated") {
                if (entry.status !== "Called" || !entry.table) {
                    res.status(400);
                    throw new Error("Only Called customers with an assigned table can be seated.");
                }

                const activeOrder = await Order.exists({
                    restaurant: restaurantId,
                    table: entry.table,
                    status: { $ne: "Cancelled" },
                    $or: [
                        { status: { $ne: "Completed" } },
                        { paymentStatus: { $ne: "Paid" } }
                    ]
                }).session(dbSession);

                if (activeOrder) {
                    res.status(400);
                    throw new Error("This table has an active unpaid order.");
                }

                const occupiedTable = await Table.findOneAndUpdate(
                    {
                        _id: entry.table,
                        restaurant: restaurantId,
                        isActive: true,
                        status: "Reserved"
                    },
                    {
                        $set: { status: "Occupied" }
                    },
                    {
                        new: true,
                        session: dbSession
                    }
                );

                if (!occupiedTable) {
                    res.status(409);
                    throw new Error("The assigned table is no longer reserved.");
                }

                entry.status = "Seated";
                entry.seatedAt = new Date();
            }

            if (status === "Cancelled") {
                if (!["Waiting", "Called"].includes(entry.status)) {
                    res.status(400);
                    throw new Error("This waiting-list entry cannot be cancelled.");
                }

                if (entry.status === "Called" && entry.table) {
                    const releasedTable = await Table.findOneAndUpdate(
                        {
                            _id: entry.table,
                            restaurant: restaurantId,
                            isActive: true,
                            status: "Reserved"
                        },
                        {
                            $set: { status: "Available" }
                        },
                        {
                            new: true,
                            session: dbSession
                        }
                    );

                    if (releasedTable) {
                        const assigned = await assignNextWaitingCustomer(
                            releasedTable,
                            restaurantId,
                            dbSession
                        );

                        if (assigned) {
                            notificationData = {
                                entry: assigned.entry,
                                table: assigned.table
                            };
                        }
                    }
                }

                entry.status = "Cancelled";
                entry.table = null;
            }

            await entry.save({ session: dbSession });
            updatedEntry = entry;
        });
    } finally {
        await dbSession.endSession();
    }

    if (notificationData) {
        await notifyCustomerCalled(
            notificationData.entry,
            notificationData.table
        );
    }

    res.status(200).json({
        success: true,
        message: `Waiting-list status updated to ${status}.`,
        waitingList: updatedEntry
    });
});
