
import mongoose from "mongoose";
import dotenv from "dotenv";

import Restaurant from "../models/Restaurant.js";
import Subscription from "../models/Subscription.js";
import SubscriptionPlan from "../models/SubscriptionPlan.js";

dotenv.config();

const run = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);

        const restaurantId = "6b291ba2ad74eb1d8dff2f38";

        const restaurant = await Restaurant.findById(restaurantId).lean();

        console.log("\n========== RESTAURANT ==========");
        console.log({
            name: restaurant?.restaurantName,
            status: restaurant?.status,
            isActive: restaurant?.isActive,
            currentSubscription: restaurant?.currentSubscription
        });

        const subscriptions = await Subscription.find({
            restaurant: restaurantId
        })
            .populate("plan", "name price trialDays durationMonths isTrialPlan")
            .sort({ createdAt: -1 })
            .lean();

        console.log("\n========== SIGNATURE SUBSCRIPTIONS ==========");
        console.log(JSON.stringify(subscriptions, null, 2));

        const plans = await SubscriptionPlan.find({
            isActive: true
        }).select("name price trialDays durationMonths isTrialPlan isActive").lean();

        console.log("\n========== AVAILABLE PLANS ==========");
        console.log(JSON.stringify(plans, null, 2));

        console.log("\n========== CHECK COMPLETED ==========");

    } catch (error) {
        console.error("ERROR:", error);
    } finally {
        await mongoose.disconnect();
    }
};

run();
