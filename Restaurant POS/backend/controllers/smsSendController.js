
import mongoose from "mongoose";
import Order from "../models/Order.js";
import SmsConsent from "../models/SmsConsent.js";
import SmsCampaign from "../models/SmsCampaign.js";
import { sendOneSignalSms } from "../services/oneSignalSmsService.js";

const normalizePhone = (phone) =>
    String(phone || "").replace(/\D/g, "");

export const sendSmsCampaign = async (req, res) => {
    let campaign;

    try {
        const restaurantId = req.user?.restaurant;
        const managerId = req.user?._id;

        const message = String(req.body.message || "").trim();
        const requestedPhones = req.body.customerPhones;

        if (!restaurantId || !mongoose.Types.ObjectId.isValid(restaurantId)) {
            return res.status(400).json({
                success: false,
                message: "Restaurant information not found."
            });
        }

        if (!managerId) {
            return res.status(401).json({
                success: false,
                message: "Manager authentication required."
            });
        }

        if (!message || message.length > 1000) {
            return res.status(400).json({
                success: false,
                message: "Message is required and must not exceed 1000 characters."
            });
        }

        if (!Array.isArray(requestedPhones) || requestedPhones.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Select at least one customer."
            });
        }

        if (requestedPhones.length > 100) {
            return res.status(400).json({
                success: false,
                message: "You can send a maximum of 100 recipients per campaign."
            });
        }

        const selectedPhones = [
            ...new Set(requestedPhones.map(normalizePhone))
        ];

        if (selectedPhones.some((phone) => phone.length !== 10)) {
            return res.status(400).json({
                success: false,
                message: "One or more mobile numbers are invalid."
            });
        }

        // Verify that every selected number belongs to this restaurant.
        const restaurantOrders = await Order.find({
            restaurant: restaurantId,
            customerPhone: { $nin: ["", null] }
        }).select("customerName customerPhone").lean();

        const restaurantCustomers = new Map();

        for (const order of restaurantOrders) {
            const phone = normalizePhone(order.customerPhone);

            if (phone.length === 10 && selectedPhones.includes(phone)) {
                restaurantCustomers.set(phone, {
                    customerName: order.customerName || "Customer",
                    customerPhone: phone
                });
            }
        }

        const validRestaurantPhones = [...restaurantCustomers.keys()];

        if (validRestaurantPhones.length !== selectedPhones.length) {
            return res.status(403).json({
                success: false,
                message: "Some selected customers do not belong to your restaurant."
            });
        }

        // Only customers with recorded explicit opt-in can receive marketing SMS.
        const consentRecords = await SmsConsent.find({
            restaurant: restaurantId,
            customerPhone: { $in: validRestaurantPhones },
            consentStatus: "Opted In"
        }).select("customerPhone").lean();

        const optedInPhones = new Set(
            consentRecords.map((record) => normalizePhone(record.customerPhone))
        );

        const eligiblePhones = validRestaurantPhones.filter(
            (phone) => optedInPhones.has(phone)
        );

        const blockedPhones = validRestaurantPhones.filter(
            (phone) => !optedInPhones.has(phone)
        );

        if (eligiblePhones.length === 0) {
            return res.status(400).json({
                success: false,
                message: "No selected customers have valid SMS marketing consent.",
                data: {
                    sent: 0,
                    blocked: blockedPhones.length
                }
            });
        }

        const recipients = eligiblePhones.map((phone) => ({
            ...restaurantCustomers.get(phone),
            status: "Pending"
        }));

        campaign = await SmsCampaign.create({
            restaurant: restaurantId,
            createdBy: managerId,
            message,
            recipients,
            totalRecipients: recipients.length,
            campaignStatus: "Processing"
        });

        try {
            const providerResponse = await sendOneSignalSms({
                phoneNumbers: eligiblePhones,
                message
            });

            const providerMessageId = providerResponse.id || "";

            campaign.recipients.forEach((recipient) => {
                recipient.status = "Accepted";
                recipient.providerMessageId = providerMessageId;
            });

            campaign.acceptedCount = recipients.length;
            campaign.campaignStatus = "Accepted";

            await campaign.save();

            await SmsConsent.updateMany(
                {
                    restaurant: restaurantId,
                    customerPhone: { $in: eligiblePhones },
                    consentStatus: "Opted In"
                },
                {
                    $set: {
                        lastMessageSentAt: new Date()
                    }
                }
            );

            return res.status(200).json({
                success: true,
                message: "SMS campaign accepted by OneSignal.",
                data: {
                    campaignId: campaign._id,
                    totalRecipients: recipients.length,
                    acceptedCount: recipients.length,
                    blockedCount: blockedPhones.length,
                    providerMessageId
                }
            });
        } catch (providerError) {
            campaign.campaignStatus = "Failed";
            campaign.failedCount = recipients.length;

            campaign.recipients.forEach((recipient) => {
                recipient.status = "Failed";
                recipient.error = providerError.message;
            });

            await campaign.save();

            return res.status(502).json({
                success: false,
                message: "OneSignal could not accept the SMS campaign.",
                data: {
                    campaignId: campaign._id,
                    failedCount: recipients.length
                }
            });
        }
    } catch (error) {
        console.error("Send SMS campaign error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to process SMS campaign.",
            error: process.env.NODE_ENV === "development"
                ? error.message
                : undefined
        });
    }
};
