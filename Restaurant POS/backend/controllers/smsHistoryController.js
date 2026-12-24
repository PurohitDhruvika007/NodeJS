
import mongoose from "mongoose";
import SmsCampaign from "../models/SmsCampaign.js";

export const getSmsCampaignHistory = async (req, res) => {
    try {
        const restaurantId = req.user?.restaurant;

        if (!restaurantId || !mongoose.Types.ObjectId.isValid(restaurantId)) {
            return res.status(400).json({
                success: false,
                message: "Restaurant information not found."
            });
        }

        const page = Math.max(
            1,
            Number.parseInt(req.query.page, 10) || 1
        );

        const limit = Math.min(
            50,
            Math.max(1, Number.parseInt(req.query.limit, 10) || 10)
        );

        const filter = {
            restaurant: restaurantId
        };

        const [campaigns, total] = await Promise.all([
            SmsCampaign.find(filter)
                .select(
                    "message recipients totalRecipients acceptedCount deliveredCount failedCount campaignStatus createdAt"
                )
                .sort({ createdAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit)
                .lean(),

            SmsCampaign.countDocuments(filter)
        ]);

        return res.status(200).json({
            success: true,
            message: "SMS campaign history fetched successfully.",
            data: {
                campaigns,
                pagination: {
                    total,
                    page,
                    limit,
                    totalPages: Math.ceil(total / limit)
                }
            }
        });
    } catch (error) {
        console.error("SMS campaign history error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch SMS campaign history."
        });
    }
};
