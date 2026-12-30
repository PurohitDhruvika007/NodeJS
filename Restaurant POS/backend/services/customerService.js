
import mongoose from "mongoose";
import Customer from "../models/Customer.js";

const syncCustomerFromOrder = async (order, mongoSession = null) => {
    try {
        if (!order) return null;

        const restaurantId = order.restaurant?._id || order.restaurant;
        const customerPhone = String(order.customerPhone || "").trim();
        const customerName = String(order.customerName || "").trim();

        // Do not save walk-in customers or invalid phone numbers.
        if (
            !restaurantId ||
            !mongoose.Types.ObjectId.isValid(restaurantId) ||
            !/^\d{10}$/.test(customerPhone) ||
            !customerName ||
            customerName.toLowerCase() === "walk-in customer"
        ) {
            return null;
        }

        const orderDate = order.createdAt || new Date();

        const updateQuery = {
            $set: {
                customerName,
                customerPhone,
                lastOrderAt: orderDate,
                isActive: true
            },
            $setOnInsert: {
                restaurant: restaurantId,
                firstOrderAt: orderDate,
                source: order.isPublicOrder
                    ? "Public Ordering"
                    : "POS"
            },
            $inc: {
                totalOrders: 1
            }
        };

        const options = {
            upsert: true,
            new: true,
            runValidators: true,
            setDefaultsOnInsert: true
        };

        if (mongoSession) {
            options.session = mongoSession;
        }

        return await Customer.findOneAndUpdate(
            {
                restaurant: restaurantId,
                customerPhone
            },
            updateQuery,
            options
        );
    } catch (error) {
        console.error(
            "Customer database sync error:",
            error.message
        );

        throw error;
    }
};

export default syncCustomerFromOrder;
