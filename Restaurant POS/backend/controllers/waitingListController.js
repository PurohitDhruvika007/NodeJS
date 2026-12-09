
import asyncHandler from "express-async-handler";
import WaitingList from "../models/WaitingList.js";
import Table from "../models/Table.js";
import { createNotification } from "../services/notificationService.js";

const generateTokenNumber = () => {
    return `WAIT-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;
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
        throw new Error("A suitable table is already available. Please open a dining session.");
    }

    const lastEntry = await WaitingList.findOne({
        status: { $in: ["Waiting", "Called"] }
    }).sort({ queuePosition: -1 });

    const queuePosition = lastEntry ? lastEntry.queuePosition + 1 : 1;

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

// Get Waiting List
const getWaitingList = asyncHandler(async (req, res) => {
    const waitingList = await WaitingList.find({
        status: { $in: ["Waiting", "Called"] }
    })
        .populate("addedBy", "name")
        .populate("table", "tableNumber name capacity")
        .sort({ queuePosition: 1 });

    res.status(200).json({
        success: true,
        count: waitingList.length,
        waitingList
    });
});

// Update Waiting List Status
const updateWaitingListStatus = asyncHandler(async (req, res) => {
    const { status, tableId } = req.body;

    const allowedStatuses = ["Called", "Seated", "Cancelled"];

    if (!allowedStatuses.includes(status)) {
        res.status(400);
        throw new Error("Invalid waiting list status.");
    }

    const entry = await WaitingList.findById(req.params.id);

    if (!entry) {
        res.status(404);
        throw new Error("Waiting list entry not found.");
    }

    if (!["Waiting", "Called"].includes(entry.status)) {
        res.status(400);
        throw new Error("This waiting list entry is already closed.");
    }

    if (status === "Seated") {
        if (!tableId) {
            res.status(400);
            throw new Error("Please select a table.");
        }

        const table = await Table.findOneAndUpdate(
            {
                _id: tableId,
                isActive: true,
                status: "Available",
                currentSession: null,
                capacity: { $gte: entry.customerCount }
            },
            {
                $set: { status: "Reserved" }
            },
            { new: true }
        );

        if (!table) {
            res.status(400);
            throw new Error("Selected table is unavailable or too small.");
        }

        entry.table = table._id;
        entry.seatedAt = new Date();
    }

    entry.status = status;
    await entry.save();

    // Notify the employee who added this customer
    if (status === "Called" || status === "Seated") {
        try {
            await createNotification({
                recipient: entry.addedBy,
                title: status === "Called"
                    ? "Waiting Customer Called"
                    : "Customer Seated",
                message: status === "Called"
                    ? `Customer ${entry.customerName} has been called. Token: ${entry.tokenNumber}.`
                    : `Customer ${entry.customerName} has been seated. Token: ${entry.tokenNumber}.`,
                type: "Waiting List",
                relatedId: entry._id
            });
        } catch (error) {
            console.error("Waiting list notification failed:", error.message);
        }
    }

    res.status(200).json({
        success: true,
        message: `Waiting list status updated to ${status}.`,
        waitingList: entry
    });
});

export {
    addToWaitingList,
    getWaitingList,
    updateWaitingListStatus
};
