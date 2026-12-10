
import asyncHandler from "express-async-handler";
import mongoose from "mongoose";
import crypto from "crypto";

import WaitingList from "../models/WaitingList.js";
import Table from "../models/Table.js";
import { createNotification } from "../services/notificationService.js";

const generateTokenNumber = () => {
    const randomPart = crypto.randomBytes(4).toString("hex").toUpperCase();
    return `WAIT-${Date.now()}-${randomPart}`;
};

// Add Customer to Waiting List
const addToWaitingList = asyncHandler(async (req, res) => {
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
        isActive: true,
        status: "Available",
        currentSession: null,
        capacity: { $gte: count }
    });

    if (suitableTable) {
        res.status(400);
        throw new Error(
            "A suitable table is available. Please open a dining session instead."
        );
    }

    const lastEntry = await WaitingList.findOne({
        status: { $in: ["Waiting", "Called"] }
    }).sort({ queuePosition: -1 });

    const queuePosition = lastEntry
        ? lastEntry.queuePosition + 1
        : 1;

    const entry = await WaitingList.create({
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

// Get Active Waiting List
const getWaitingList = asyncHandler(async (req, res) => {
    const waitingList = await WaitingList.find({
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

// Update Waiting List Status
const updateWaitingListStatus = asyncHandler(async (req, res) => {
    const { status, tableId } = req.body;

    if (!["Called", "Cancelled"].includes(status)) {
        res.status(400);
        throw new Error(
            "Only Called or Cancelled can be updated here. A customer becomes Seated when their dining session opens."
        );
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
            const entry = await WaitingList.findById(
                req.params.id
            ).session(dbSession);

            if (!entry) {
                res.status(404);
                throw new Error("Waiting-list entry not found.");
            }

            if (status === "Called") {
                if (entry.status !== "Waiting") {
                    res.status(400);
                    throw new Error(
                        "Only customers with Waiting status can be called."
                    );
                }

                let table;

                if (tableId) {
                    table = await Table.findOne({
                        _id: tableId,
                        isActive: true,
                        status: "Available",
                        currentSession: null,
                        capacity: { $gte: entry.customerCount }
                    }).session(dbSession);
                } else {
                    table = await Table.findOne({
                        isActive: true,
                        status: "Available",
                        currentSession: null,
                        capacity: { $gte: entry.customerCount }
                    })
                        .sort({ capacity: 1, tableNumber: 1 })
                        .session(dbSession);
                }

                if (!table) {
                    res.status(400);
                    throw new Error(
                        "No suitable available table found for this customer."
                    );
                }

                const reservedTable = await Table.findOneAndUpdate(
                    {
                        _id: table._id,
                        isActive: true,
                        status: "Available",
                        currentSession: null,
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
                    throw new Error(
                        "The selected table is no longer available. Please try again."
                    );
                }

                entry.status = "Called";
                entry.table = reservedTable._id;

                notificationData = {
                    recipient: entry.addedBy,
                    title: "Waiting Customer Called",
                    message: `${entry.customerName} (Token ${entry.tokenNumber}) can now be seated at Table ${reservedTable.tableNumber}.`,
                    type: "Waiting List",
                    relatedId: entry._id
                };
            }

            if (status === "Cancelled") {
                if (!["Waiting", "Called"].includes(entry.status)) {
                    res.status(400);
                    throw new Error(
                        "This waiting-list entry cannot be cancelled."
                    );
                }

                if (entry.status === "Called" && entry.table) {
                    const releasedTable = await Table.findOneAndUpdate(
                        {
                            _id: entry.table,
                            status: "Reserved",
                            currentSession: null
                        },
                        {
                            $set: { status: "Available" }
                        },
                        {
                            new: true,
                            session: dbSession
                        }
                    );

                    if (!releasedTable) {
                        res.status(409);
                        throw new Error(
                            "The assigned table cannot be released. Please check its current status."
                        );
                    }

                    // Find the earliest waiting customer suitable for this table
                    const nextCustomer = await WaitingList.findOne({
                        status: "Waiting",
                        customerCount: {
                            $lte: releasedTable.capacity
                        }
                    })
                        .sort({ queuePosition: 1, createdAt: 1 })
                        .session(dbSession);

                    if (nextCustomer) {
                        // Reserve the released table for the next customer
                        const reservedTable = await Table.findOneAndUpdate(
                            {
                                _id: releasedTable._id,
                                status: "Available",
                                currentSession: null,
                                isActive: true
                            },
                            {
                                $set: { status: "Reserved" }
                            },
                            {
                                new: true,
                                session: dbSession
                            }
                        );

                        if (reservedTable) {
                            nextCustomer.status = "Called";
                            nextCustomer.table = reservedTable._id;

                            await nextCustomer.save({
                                session: dbSession
                            });

                            notificationData = {
                                recipient: nextCustomer.addedBy,
                                title: "Waiting Customer Called",
                                message: `${nextCustomer.customerName} (Token ${nextCustomer.tokenNumber}) can now be seated at Table ${reservedTable.tableNumber}.`,
                                type: "Waiting List",
                                relatedId: nextCustomer._id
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

    // Send notification after successful transaction
    if (notificationData) {
        try {
            await createNotification(notificationData);
        } catch (error) {
            console.error(
                "Waiting-list notification failed:",
                error.message
            );
        }
    }

    res.status(200).json({
        success: true,
        message: `Waiting-list status updated to ${status}.`,
        waitingList: updatedEntry
    });
});

export {
    addToWaitingList,
    getWaitingList,
    updateWaitingListStatus
};
