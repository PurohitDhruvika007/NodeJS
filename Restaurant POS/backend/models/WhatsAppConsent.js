
import mongoose from "mongoose";

const whatsappConsentSchema = new mongoose.Schema(
    {
        restaurant: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Restaurant",
            required: true,
            index: true
        },

        customerName: {
            type: String,
            trim: true,
            default: ""
        },

        customerPhone: {
            type: String,
            required: true,
            trim: true
        },

        consentStatus: {
            type: String,
            enum: ["Opted In", "Opted Out", "Not Given"],
            default: "Not Given",
            required: true
        },

        consentSource: {
            type: String,
            enum: [
                "Public Ordering",
                "Manager",
                "Other"
            ],
            default: "Public Ordering"
        },

        consentDate: {
            type: Date,
            default: null
        },

        optedOutAt: {
            type: Date,
            default: null
        },

        lastMessageOpenedAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);

whatsappConsentSchema.index(
    {
        restaurant: 1,
        customerPhone: 1
    },
    {
        unique: true
    }
);

const WhatsAppConsent = mongoose.model(
    "WhatsAppConsent",
    whatsappConsentSchema
);

export default WhatsAppConsent;
