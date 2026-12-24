
import mongoose from "mongoose";
import SmsConsent from "../models/SmsConsent.js";

export const savePublicSmsConsent = async (req, res) => {
    try {
        const restaurantId = req.restaurant?._id || req.restaurant;

        const {
            customerName,
            customerPhone,
            smsMarketingConsent
        } = req.body;

        if (
            !restaurantId ||
            !mongoose.Types.ObjectId.isValid(restaurantId)
        ) {
            return res.status(400).json({
                success: false,
                message: "Restaurant could not be identified."
            });
        }

        if (smsMarketingConsent !== true) {
            return res.status(200).json({
                success: true,
                message: "No SMS marketing consent provided. No consent record created."
            });
        }

        const phone = String(customerPhone || "").replace(/\D/g, "");

        if (phone.length !== 10) {
            return res.status(400).json({
                success: false,
                message: "Valid 10-digit mobile number is required."
            });
        }

        const consent = await SmsConsent.findOneAndUpdate(
            {
                restaurant: restaurantId,
                customerPhone: phone
            },
            {
                $set: {
                    customerName: String(customerName || "").trim(),
                    customerPhone: phone,
                    consentStatus: "Opted In",
                    consentSource: "Public Ordering",
                    consentDate: new Date(),
                    optedOutAt: null
                }
            },
            {
                new: true,
                upsert: true,
                runValidators: true
            }
        );

        return res.status(200).json({
            success: true,
            message: "Customer SMS marketing consent saved successfully.",
            data: {
                customerPhone: consent.customerPhone,
                consentStatus: consent.consentStatus,
                consentDate: consent.consentDate
            }
        });
    } catch (error) {
        console.error("Public SMS consent error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to save SMS consent."
        });
    }
};
