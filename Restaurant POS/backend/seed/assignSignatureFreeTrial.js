
import mongoose from "mongoose";
import dotenv from "dotenv";

import connectDB from "../config/db.js";
import Restaurant from "../models/Restaurant.js";
import Subscription from "../models/Subscription.js";
import SubscriptionPlan from "../models/SubscriptionPlan.js";

dotenv.config();

const RESTAURANT_ID = "6b291ba2ad74eb1d8dff2f38";
const PLAN_NAME = "14 Days Free Trial";

const assignSignatureFreeTrial = async () => {
    try {
        await connectDB();

        console.log("\n========== SIGNATURE FREE TRIAL ASSIGNMENT ==========\n");

        const restaurant = await Restaurant.findById(RESTAURANT_ID);

        if (!restaurant) {
            throw new Error("Signature Restaurant not found.");
        }

        const plan = await SubscriptionPlan.findOne({
            name: PLAN_NAME,
            isTrialPlan: true,
            isActive: true
        });

        if (!plan) {
            throw new Error("Active 14 Days Free Trial plan not found.");
        }

        if (
            restaurant.currentSubscription &&
            await Subscription.exists({
                _id: restaurant.currentSubscription,
                restaurant: restaurant._id,
                status: { $in: ["Trial", "Active"] },
                endDate: { $gt: new Date() }
            })
        ) {
            console.log("Restaurant already has a valid current subscription.");
            return;
        }

        const existingSubscription = await Subscription.findOne({
            restaurant: restaurant._id,
            status: { $in: ["Trial", "Active", "Pending"] },
            endDate: { $gt: new Date() }
        });

        if (existingSubscription) {
            throw new Error(
                "An active, trial or pending subscription already exists. No changes made."
            );
        }

        const startDate = new Date();
        const endDate = new Date(startDate);
        endDate.setDate(endDate.getDate() + plan.trialDays);

        const subscription = await Subscription.create({
            restaurant: restaurant._id,
            plan: plan._id,
            startDate,
            endDate,
            status: "Trial",
            amount: 0,
            currency: plan.currency || "INR",
            paymentStatus: "Not Required",
            autoRenew: false,
            createdBy: null
        });

        restaurant.currentSubscription = subscription._id;
        restaurant.status = "Active";
        restaurant.isActive = true;
        restaurant.trialStartDate = startDate;
        restaurant.trialEndDate = endDate;

        await restaurant.save();

        console.log("FREE TRIAL ASSIGNED SUCCESSFULLY");
        console.log({
            restaurant: restaurant.restaurantName,
            subscriptionId: subscription._id,
            plan: plan.name,
            status: subscription.status,
            paymentStatus: subscription.paymentStatus,
            startDate: subscription.startDate,
            endDate: subscription.endDate,
            restaurantStatus: restaurant.status,
            isActive: restaurant.isActive
        });

        console.log("\n========== COMPLETED ==========\n");

    } catch (error) {
        console.error("\nASSIGNMENT FAILED:", error.message);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
};

assignSignatureFreeTrial();
