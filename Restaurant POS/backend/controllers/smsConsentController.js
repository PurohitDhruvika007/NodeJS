
import mongoose from "mongoose";
import SmsConsent from "../models/SmsConsent.js";

const normalizePhone = (phone) => String(phone || "").replace(/\D/g, "");

export const updateSmsConsent = async (req, res) => {
    try {
        const restaurantId = req.user?.restaurant;
        const { customerPhone, customerName, consentStatus } = req.body;

        if (!restaurantId || !mongoose.Types.ObjectId.isValid(restaurantId)) {
            return res.status(400).json({
                success: false,
                message: "Restaurant information not found."
            });
        }

        if (!customerPhone || !["Opted In", "Opted Out"].includes(consentStatus)) {
            return res.status(400).json({
                success: false,
                message: "Valid customer phone and consent status are required."
            });
        }

        const phone = normalizePhone(customerPhone);

        if (phone.length !== 10) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid 10-digit Indian mobile number."
            });
        }

        const existing = await SmsConsent.findOne({
            restaurant: restaurantId,
            customerPhone: phone
        });

        if (consentStatus === "Opted In" && existing?.consentStatus !== "Opted In") {
            return res.status(400).json({
                success: false,
                message: "Do not manually opt in a customer. Record opt-in only after explicit customer consent through an approved consent process."
            });
        }

        const consent = await SmsConsent.findOneAndUpdate(
            {
                restaurant: restaurantId,
                customerPhone: phone
            },
            {
                $set: {
                    customerName: customerName || "",
                    consentStatus,
                    consentSource: "Customer Request",
                    ...(consentStatus === "Opted Out"
                        ? { optedOutAt: new Date() }
                        : {})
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
            message: "SMS consent status updated.",
            data: consent
        });
    } catch (error) {
        console.error("Update SMS consent error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to update SMS consent."
        });
    }
};
