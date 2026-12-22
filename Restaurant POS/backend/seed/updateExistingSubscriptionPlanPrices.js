
import mongoose from "mongoose";
import dotenv from "dotenv";
import SubscriptionPlan from "../models/SubscriptionPlan.js";

dotenv.config();

const planPrices = [
    { name: "3 Months Plan", price: 999 },
    { name: "6 Months Plan", price: 1799 },
    { name: "1 Year Plan", price: 2999 }
];

const updateExistingPlanPrices = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);

        console.log("MongoDB Connected.");

        for (const item of planPrices) {
            const plan = await SubscriptionPlan.findOne({
                name: item.name
            });

            if (!plan) {
                console.log(`Plan not found: ${item.name}`);
                continue;
            }

            if (plan.price !== 0) {
                console.log(
                    `${item.name}: Existing price ₹${plan.price} preserved.`
                );
                continue;
            }

            plan.price = item.price;
            await plan.save();

            console.log(
                `${item.name}: Price updated to ₹${item.price}.`
            );
        }

        console.log("Subscription plan price update completed.");
    } catch (error) {
        console.error("Price update failed:", error.message);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
};

updateExistingPlanPrices();
