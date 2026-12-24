
import mongoose from "mongoose";

const smsConsentSchema = new mongoose.Schema(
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
            index: true
        },

        consentSource: {
            type: String,
            enum: ["Public Ordering", "POS", "Manager", "Customer Request"],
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

        lastMessageSentAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);

smsConsentSchema.index(
    { restaurant: 1, customerPhone: 1 },
    { unique: true }
);

const SmsConsent = mongoose.model("SmsConsent", smsConsentSchema);

export default SmsConsent;
