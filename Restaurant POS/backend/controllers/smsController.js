
import mongoose from "mongoose";
import Order from "../models/Order.js";
import SmsConsent from "../models/SmsConsent.js";

export const getSmsCustomers = async (req, res) => {
    try {
        const restaurantId = req.user?.restaurant;

        if (!restaurantId || !mongoose.Types.ObjectId.isValid(restaurantId)) {
            return res.status(400).json({
                success: false,
                message: "Restaurant information not found."
            });
        }

        const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
        const limit = Math.min(
            100,
            Math.max(1, Number.parseInt(req.query.limit, 10) || 20)
        );
        const search = String(req.query.search || "").trim();

        const matchStage = {
            restaurant: new mongoose.Types.ObjectId(restaurantId),
            customerPhone: { $nin: ["", null] }
        };

        if (search) {
            matchStage.$or = [
                { customerName: { $regex: search, $options: "i" } },
                { customerPhone: { $regex: search, $options: "i" } }
            ];
        }

        const groupedCustomers = await Order.aggregate([
            { $match: matchStage },
            {
                $group: {
                    _id: "$customerPhone",
                    customerName: { $last: "$customerName" },
                    customerPhone: { $first: "$customerPhone" },
                    totalOrders: { $sum: 1 },
                    lastOrderAt: { $max: "$createdAt" }
                }
            },
            { $sort: { lastOrderAt: -1 } }
        ]);

        const total = groupedCustomers.length;
        const startIndex = (page - 1) * limit;
        const customers = groupedCustomers.slice(startIndex, startIndex + limit);

        const phoneNumbers = customers.map(
            (customer) => customer.customerPhone
        );

        const consentRecords = await SmsConsent.find({
            restaurant: restaurantId,
            customerPhone: { $in: phoneNumbers }
        }).select("customerPhone consentStatus consentDate optedOutAt");

        const consentMap = new Map(
            consentRecords.map((record) => [
                record.customerPhone,
                record
            ])
        );

        const result = customers.map((customer) => {
            const consent = consentMap.get(customer.customerPhone);

            return {
                customerName: customer.customerName || "Customer",
                customerPhone: customer.customerPhone,
                totalOrders: customer.totalOrders,
                lastOrderAt: customer.lastOrderAt,
                consentStatus: consent?.consentStatus || "Not Given",
                consentDate: consent?.consentDate || null,
                optedOutAt: consent?.optedOutAt || null
            };
        });

        return res.status(200).json({
            success: true,
            message: "Customers fetched successfully.",
            data: {
                customers: result,
                pagination: {
                    total,
                    page,
                    limit,
                    totalPages: Math.ceil(total / limit)
                }
            }
        });
    } catch (error) {
        console.error("Get SMS customers error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch SMS customers.",
            error: process.env.NODE_ENV === "development"
                ? error.message
                : undefined
        });
    }
};
