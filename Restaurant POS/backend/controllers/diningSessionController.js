
import asyncHandler from "express-async-handler";
import mongoose from "mongoose";
import DiningSession from "../models/DiningSession.js";
import Table from "../models/Table.js";
import Order from "../models/Order.js";
import WaitingList from "../models/WaitingList.js";
import { createNotification } from "../services/notificationService.js";

const openDiningSession = asyncHandler(async (req, res) => {
    const { tableId, waitingListId } = req.body;

    if (!mongoose.Types.ObjectId.isValid(tableId)) {
        res.status(400);
        throw new Error("Invalid table ID.");
    }

    if (
        waitingListId &&
        !mongoose.Types.ObjectId.isValid(waitingListId)
    ) {
        res.status(400);
        throw new Error("Invalid waiting-list ID.");
    }

    const dbSession = await mongoose.startSession();

    let createdSessionId;

    try {
        await dbSession.withTransaction(async () => {
            const table = await Table.findOne({
                _id: tableId,
                isActive: true
            }).session(dbSession);

            if (!table) {
                res.status(404);
                throw new Error("Table not found.");
            }

            let customerCount;
            let customerName = "";
            let customerPhone = "";
            let waitingCustomer = null;

            if (waitingListId) {
                waitingCustomer = await WaitingList.findOne({
                    _id: waitingListId,
                    status: "Called",
                    table: table._id
                }).session(dbSession);

                if (!waitingCustomer) {
                    res.status(400);
                    throw new Error(
                        "This waiting-list customer has not been called or is not assigned to this table."
                    );
                }

                if (table.status !== "Reserved" || table.currentSession) {
                    res.status(409);
                    throw new Error(
                        "The reserved table is no longer available."
                    );
                }

                customerCount = waitingCustomer.customerCount;
                customerName = waitingCustomer.customerName;
                customerPhone = waitingCustomer.customerPhone;
            } else {
                customerCount = Number(req.body.customerCount);
                customerName = req.body.customerName || "";
                customerPhone = req.body.customerPhone || "";

                if (
                    !Number.isInteger(customerCount) ||
                    customerCount < 1
                ) {
                    res.status(400);
                    throw new Error(
                        "Customer count must be a positive whole number."
                    );
                }

                if (table.status !== "Available" || table.currentSession) {
                    res.status(409);
                    throw new Error(
                        "This table is not available. Please select another table."
                    );
                }
            }

            if (customerCount > table.capacity) {
                res.status(400);
                throw new Error(
                    `This table can accommodate only ${table.capacity} customers.`
                );
            }

            const [diningSession] = await DiningSession.create(
                [
                    {
                        table: table._id,
                        openedBy: req.user._id,
                        customerCount,
                        customerName,
                        customerPhone
                    }
                ],
                { session: dbSession }
            );

            const updatedTable = await Table.findOneAndUpdate(
                {
                    _id: table._id,
                    isActive: true,
                    status: waitingListId ? "Reserved" : "Available",
                    currentSession: null
                },
                {
                    $set: {
                        status: "Occupied",
                        currentSession: diningSession._id
                    }
                },
                {
                    new: true,
                    session: dbSession
                }
            );

            if (!updatedTable) {
                res.status(409);
                throw new Error(
                    "This table is no longer available. Please try another table."
                );
            }

            if (waitingCustomer) {
                const seatedCustomer = await WaitingList.findOneAndUpdate(
                    {
                        _id: waitingCustomer._id,
                        status: "Called",
                        table: table._id
                    },
                    {
                        $set: {
                            status: "Seated",
                            seatedAt: new Date()
                        }
                    },
                    {
                        new: true,
                        runValidators: true,
                        session: dbSession
                    }
                );

                if (!seatedCustomer) {
                    res.status(409);
                    throw new Error(
                        "Unable to confirm the waiting-list customer. Please try again."
                    );
                }
            }

            createdSessionId = diningSession._id;
        });
    } finally {
        await dbSession.endSession();
    }

    const populatedSession = await DiningSession.findById(createdSessionId)
        .populate("table", "tableNumber name capacity status")
        .populate("openedBy", "name email");

    res.status(201).json({
        success: true,
        message: waitingListId
            ? "Waiting-list customer seated and dining session opened successfully."
            : "Dining session opened successfully.",
        session: populatedSession
    });
});

const getActiveSessions = asyncHandler(async (req, res) => {
    const filter = { status: "Active" };

    if (req.user.role === "Employee") {
        filter.openedBy = req.user._id;
    }

    const sessions = await DiningSession.find(filter)
        .populate("table", "tableNumber name capacity status")
        .populate("openedBy", "name email")
        .sort({ openedAt: -1 });

    res.status(200).json({
        success: true,
        count: sessions.length,
        sessions
    });
});

const getDiningSessionById = asyncHandler(async (req, res) => {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        res.status(400);
        throw new Error("Invalid dining session ID.");
    }

    const session = await DiningSession.findById(req.params.id)
        .populate("table", "tableNumber name capacity status")
        .populate("openedBy", "name email");

    if (!session) {
        res.status(404);
        throw new Error("Dining session not found.");
    }

    if (
        req.user.role === "Employee" &&
        session.openedBy._id.toString() !== req.user._id.toString()
    ) {
        res.status(403);
        throw new Error("You can only access your own dining sessions.");
    }

    res.status(200).json({
        success: true,
        session
    });
});

const closeDiningSession = asyncHandler(async (req, res) => {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        res.status(400);
        throw new Error("Invalid dining session ID.");
    }

    const dbSession = await mongoose.startSession();

    let closedSessionId;
    let releasedTableId;
    let waitingCustomerCalled = null;
    let notificationRecipient = null;

    try {
        await dbSession.withTransaction(async () => {
            const diningSession = await DiningSession.findById(
                req.params.id
            ).session(dbSession);

            if (!diningSession) {
                res.status(404);
                throw new Error("Dining session not found.");
            }

            if (
                req.user.role === "Employee" &&
                diningSession.openedBy.toString() !== req.user._id.toString()
            ) {
                res.status(403);
                throw new Error(
                    "You can only close dining sessions opened by you."
                );
            }

            if (diningSession.status !== "Active") {
                res.status(400);
                throw new Error("This dining session is already closed.");
            }

            const unpaidOrders = await Order.find({
                diningSession: diningSession._id,
                status: { $ne: "Cancelled" },
                $or: [
                    { status: { $nin: ["Completed", "Cancelled"] } },
                    { paymentStatus: { $ne: "Paid" } }
                ]
            })
                .select("orderId status paymentStatus")
                .session(dbSession);

            if (unpaidOrders.length > 0) {
                res.status(400);
                throw new Error(
                    "Complete and fully pay all active orders before closing this dining session."
                );
            }

            const table = await Table.findOne({
                _id: diningSession.table,
                currentSession: diningSession._id,
                isActive: true,
                status: "Occupied"
            }).session(dbSession);

            if (!table) {
                res.status(409);
                throw new Error(
                    "The table is not correctly linked to this dining session."
                );
            }

            const closedSession = await DiningSession.findOneAndUpdate(
                {
                    _id: diningSession._id,
                    status: "Active"
                },
                {
                    $set: {
                        status: "Closed",
                        closedAt: new Date()
                    }
                },
                {
                    new: true,
                    session: dbSession
                }
            );

            if (!closedSession) {
                res.status(409);
                throw new Error(
                    "This dining session could not be closed. Please try again."
                );
            }

            const updatedTable = await Table.findOneAndUpdate(
                {
                    _id: table._id,
                    currentSession: diningSession._id,
                    status: "Occupied"
                },
                {
                    $set: {
                        status: "Available",
                        currentSession: null
                    }
                },
                {
                    new: true,
                    session: dbSession
                }
            );

            if (!updatedTable) {
                res.status(409);
                throw new Error(
                    "Unable to release the table. Please try again."
                );
            }

            const nextCustomer = await WaitingList.findOne({
                status: "Waiting",
                customerCount: { $lte: updatedTable.capacity }
            })
                .sort({ queuePosition: 1, createdAt: 1 })
                .session(dbSession);

            if (nextCustomer) {
                const calledCustomer = await WaitingList.findOneAndUpdate(
                    {
                        _id: nextCustomer._id,
                        status: "Waiting",
                        customerCount: { $lte: updatedTable.capacity }
                    },
                    {
                        $set: {
                            status: "Called",
                            table: updatedTable._id
                        }
                    },
                    {
                        new: true,
                        runValidators: true,
                        session: dbSession
                    }
                );

                if (calledCustomer) {
                    const reservedTable = await Table.findOneAndUpdate(
                        {
                            _id: updatedTable._id,
                            status: "Available",
                            currentSession: null
                        },
                        {
                            $set: {
                                status: "Reserved"
                            }
                        },
                        {
                            new: true,
                            session: dbSession
                        }
                    );

                    if (!reservedTable) {
                        throw new Error(
                            "Unable to reserve the table for the waiting customer."
                        );
                    }

                    waitingCustomerCalled = calledCustomer;
                    notificationRecipient = calledCustomer.addedBy;
                }
            }

            closedSessionId = closedSession._id;
            releasedTableId = updatedTable._id;
        });
    } finally {
        await dbSession.endSession();
    }

    if (waitingCustomerCalled && notificationRecipient) {
        try {
            await createNotification({
                recipient: notificationRecipient,
                title: "Waiting Customer Called",
                message: `${waitingCustomerCalled.customerName} (Token ${waitingCustomerCalled.tokenNumber}) can now be seated at Table ${waitingCustomerCalled.table ? "assigned" : ""}.`,
                type: "Waiting List",
                relatedId: waitingCustomerCalled._id
            });
        } catch (error) {
            console.error(
                "Waiting-list notification failed:",
                error.message
            );
        }
    }

    const closedSession = await DiningSession.findById(closedSessionId)
        .populate("table", "tableNumber name capacity status")
        .populate("openedBy", "name email");

    const updatedTable = await Table.findById(releasedTableId);

    res.status(200).json({
        success: true,
        message: "Dining session closed and table released successfully.",
        session: closedSession,
        table: updatedTable,
        waitingCustomerCalled
    });
});

export {
    openDiningSession,
    getActiveSessions,
    getDiningSessionById,
    closeDiningSession
};
