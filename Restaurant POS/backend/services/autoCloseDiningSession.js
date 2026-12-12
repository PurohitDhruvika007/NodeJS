
import DiningSession from "../models/DiningSession.js";
import Order from "../models/Order.js";
import Table from "../models/Table.js";
import WaitingList from "../models/WaitingList.js";

const autoCloseDiningSession = async (diningSessionId, mongoSession) => {
    const session = await DiningSession.findById(diningSessionId).session(mongoSession);

    if (!session || session.status !== "Active") {
        return { closed: false };
    }

    const orders = await Order.find({
        diningSession: diningSessionId,
        status: { $ne: "Cancelled" }
    }).session(mongoSession);

    if (!orders.length) {
        return { closed: false };
    }

    const hasPendingOrders = orders.some((order) => {
        const paid = Number(order.amountPaid || 0);
        const total = Number(order.totalAmount || 0);

        return (
            order.status !== "Completed" ||
            order.paymentStatus !== "Paid" ||
            paid + 0.001 < total
        );
    });

    if (hasPendingOrders) {
        return { closed: false };
    }

    const table = await Table.findOne({
        _id: session.table,
        currentSession: session._id,
        status: "Occupied",
        isActive: true
    }).session(mongoSession);

    if (!table) {
        return { closed: false };
    }

    const waitingCustomer = await WaitingList.findOne({
        status: "Waiting",
        customerCount: { $lte: table.capacity }
    })
        .sort({ queuePosition: 1, createdAt: 1 })
        .session(mongoSession);

    session.status = "Closed";
    session.closedAt = new Date();
    await session.save({ session: mongoSession });

    if (waitingCustomer) {
        waitingCustomer.status = "Called";
        waitingCustomer.table = table._id;
        await waitingCustomer.save({ session: mongoSession });

        table.status = "Reserved";
        table.currentSession = null;
    } else {
        table.status = "Available";
        table.currentSession = null;
    }

    await table.save({ session: mongoSession });

    return {
        closed: true,
        sessionId: session._id,
        tableId: table._id,
        tableNumber: table.tableNumber,
        waitingCustomer: waitingCustomer
            ? {
                id: waitingCustomer._id,
                tokenNumber: waitingCustomer.tokenNumber,
                customerName: waitingCustomer.customerName,
                customerPhone: waitingCustomer.customerPhone
            }
            : null
    };
};

export default autoCloseDiningSession;
