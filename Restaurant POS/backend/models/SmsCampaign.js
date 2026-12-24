
import mongoose from "mongoose";

const smsCampaignSchema = new mongoose.Schema(
    {
        restaurant: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Restaurant",
            required: true,
            index: true
        },

        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        message: {
            type: String,
            required: true,
            trim: true,
            maxlength: 1000
        },

        recipients: [
            {
                customerName: {
                    type: String,
                    default: ""
                },
                customerPhone: {
                    type: String,
                    required: true
                },
                status: {
                    type: String,
                    enum: [
                        "Pending",
                        "Accepted",
                        "Delivered",
                        "Failed",
                        "Undelivered"
                    ],
                    default: "Pending"
                },
                providerMessageId: {
                    type: String,
                    default: ""
                },
                error: {
                    type: String,
                    default: ""
                }
            }
        ],

        totalRecipients: {
            type: Number,
            default: 0
        },

        acceptedCount: {
            type: Number,
            default: 0
        },

        deliveredCount: {
            type: Number,
            default: 0
        },

        failedCount: {
            type: Number,
            default: 0
        },

        campaignStatus: {
            type: String,
            enum: [
                "Draft",
                "Processing",
                "Accepted",
                "Partially Failed",
                "Failed"
            ],
            default: "Draft"
        }
    },
    {
        timestamps: true
    }
);

const SmsCampaign = mongoose.model("SmsCampaign", smsCampaignSchema);

export default SmsCampaign;
