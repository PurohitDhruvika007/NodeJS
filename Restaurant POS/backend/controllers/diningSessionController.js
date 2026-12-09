
import asyncHandler from "express-async-handler";
import mongoose from "mongoose";
import DiningSession from "../models/DiningSession.js";
import Table from "../models/Table.js";
import Order from "../models/Order.js";
import WaitingList from "../models/WaitingList.js";
import { createNotification } from "../services/notificationService.js";

const openDiningSession = asyncHandler(async (req, res) => {
    const {
        tableId,
        customerCount,
        customerName,
        customerPhone
    } = req.body;

    if (!mongoose.Types.ObjectId.isValid(tableId)) {
        res.status(400);
        throw new Error("Invalid table ID.");
    }

    const count = Number(customerCount);

    if (!Number.isInteger(count) || count < 1) {
        res.status(400);
        throw new Error("Customer count must be a positive whole number.");
    }

    const table = await Table.findOne({
        _id: tableId,
        isActive: true
    });

    if (!table) {
        res.status(404);
        throw new Error("Table not found.");
    }

    if (count > table.capacity) {
        res.status(400);
        throw new Error(`This table can accommodate only ${table.capacity} customers.`);
    }

    const diningSession = await DiningSession.create({
        table: table._id,
        openedBy: req.user._id,
        customerCount: count,
        customerName: customerName || "",
        customerPhone: customerPhone || ""
    });

    const updatedTable = await Table.findOneAndUpdate(
        {
            _id: table._id,
            isActive: true,
            status: "Available",
            currentSession: null
        },
        {
            $set: {
                status: "Occupied",
                currentSession: diningSession._id
            }
        },
        { new: true }
    );

    if (!updatedTable) {
        await DiningSession.findByIdAndDelete(diningSession._id);
        res.status(409);
        throw new Error("This table is no longer available. Please select another table.");
    }

    const populatedSession = await DiningSession.findById(diningSession._id)
        .populate("table", "tableNumber name capacity")
        .populate("openedBy", "name email");

    res.status(201).json({
        success: true,
        message: "Dining session opened successfully.",
        session: populatedSession
    });
});

const getActiveSessions = asyncHandler(async (req, res) => {
    const sessions = await DiningSession.find({ status: "Active" })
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
    const session = await DiningSession.findById(req.params.id)
        .populate("table", "tableNumber name capacity status")
        .populate("openedBy", "name email");

    if (!session) {
        res.status(404);
        throw new Error("Dining session not found.");
    }

    res.status(200).json({
        success: true,
        session
    });
});

// @desc Close dining session and release table
// @route PATCH /api/sessions/:id/close
const closeDiningSession = asyncHandler(async (req, res) => {
    const session = await DiningSession.findById(req.params.id);

    if (!session) {
        res.status(404);
        throw new Error("Dining session not found.");
    }

    if (session.status !== "Active") {
        res.status(400);
        throw new Error("This dining session is already closed.");
    }

    const unpaidOrders = await Order.find({
        diningSession: session._id,
        status: { $ne: "Cancelled" },
        $or: [
            { status: { $nin: ["Completed", "Cancelled"] } },
            { paymentStatus: { $ne: "Paid" } }
        ]
    }).select("orderId status paymentStatus");

    if (unpaidOrders.length > 0) {
        res.status(400);
        throw new Error(
            "Complete and fully pay all active orders before closing this dining session."
        );
    }

    const table = await Table.findOne({
        _id: session.table,
        currentSession: session._id,
        isActive: true
    });

    if (!table) {
        res.status(409);
        throw new Error("The table is not linked to this dining session.");
    }

    session.status = "Closed";
    await session.save();

    const updatedTable = await Table.findOneAndUpdate(
        {
            _id: table._id,
            currentSession: session._id
        },
        {
            $set: {
                status: "Available",
                currentSession: null
            }
        },
        { new: true }
    );

    if (!updatedTable) {
        session.status = "Active";
        await session.save();

        res.status(409);
        throw new Error("Unable to release the table. Please try again.");
    }

    let waitingCustomerCalled = null;

    const nextCustomer = await WaitingList.findOne({
        status: "Waiting",
        customerCount: { $lte: updatedTable.capacity }
    }).sort({
        queuePosition: 1,
        createdAt: 1
    });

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
                runValidators: true
            }
        );

        if (calledCustomer) {
            waitingCustomerCalled = calledCustomer;

            if (calledCustomer.addedBy) {
                try {
                    await createNotification({
                        recipient: calledCustomer.addedBy,
                        title: "Waiting Customer Called",
                        message: `${calledCustomer.customerName} (Token ${calledCustomer.tokenNumber}) can now be seated at Table ${updatedTable.tableNumber}.`,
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

    res.status(200).json({
        success: true,
        message: "Dining session closed and table released successfully.",
        session,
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
