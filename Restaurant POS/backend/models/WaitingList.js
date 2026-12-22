
import mongoose from "mongoose";

const waitingListSchema = new mongoose.Schema(
    {
        restaurant: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Restaurant",
            required: true,
            index: true
        },

        tokenNumber: {
            type: String,
            required: true,
            trim: true
        },

        customerName: {
            type: String,
            required: true,
            trim: true
        },

        customerPhone: {
            type: String,
            required: true,
            trim: true
        },

        customerCount: {
            type: Number,
            required: true,
            min: 1
        },

        queuePosition: {
            type: Number,
            required: true,
            min: 1
        },

        table: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Table",
            default: null
        },

        status: {
            type: String,
            enum: ["Waiting", "Called", "Seated", "Cancelled"],
            default: "Waiting"
        },

        addedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        seatedAt: {
            type: Date,
            default: null
        }
    },
    { timestamps: true }
);

waitingListSchema.index(
    { restaurant: 1, tokenNumber: 1 },
    { unique: true }
);

waitingListSchema.index({
    restaurant: 1,
    status: 1,
    queuePosition: 1
});

waitingListSchema.index({
    restaurant: 1,
    createdAt: -1
});

const WaitingList = mongoose.model("WaitingList", waitingListSchema);

export default WaitingList;
