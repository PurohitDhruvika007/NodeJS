
import dotenv from "dotenv";
import mongoose from "mongoose";

import connectDB from "../config/db.js";
import SubscriptionPlan from "../models/SubscriptionPlan.js";

dotenv.config();

const defaultPlans = [
    {
        name: "14 Days Free Trial",
        description: "Try all Restaurant POS features free for 14 days.",
        durationMonths: 0,
        trialDays: 14,
        price: 0,
        currency: "INR",
        features: [
            "Restaurant POS access",
            "Order management",
            "Table management",
            "Employee management",
            "Kitchen management",
            "Invoice management",
            "Dashboard and reports"
        ],
        maxUsers: 5,
        isTrialPlan: true,
        isActive: true
    },
    {
        name: "3 Months Plan",
        description: "Restaurant POS subscription for 3 months.",
        durationMonths: 3,
        trialDays: 0,
        price: 0,
        currency: "INR",
        features: [
            "Restaurant POS access",
            "Order management",
            "Table management",
            "Employee management",
            "Kitchen management",
            "Invoice management",
            "Dashboard and reports"
        ],
        maxUsers: 10,
        isTrialPlan: false,
        isActive: true
    },
    {
        name: "6 Months Plan",
        description: "Restaurant POS subscription for 6 months.",
        durationMonths: 6,
        trialDays: 0,
        price: 0,
        currency: "INR",
        features: [
            "Restaurant POS access",
            "Order management",
            "Table management",
            "Employee management",
            "Kitchen management",
            "Invoice management",
            "Dashboard and reports"
        ],
        maxUsers: 20,
        isTrialPlan: false,
        isActive: true
    },
    {
        name: "1 Year Plan",
        description: "Restaurant POS subscription for 1 year.",
        durationMonths: 12,
        trialDays: 0,
        price: 0,
        currency: "INR",
        features: [
            "Restaurant POS access",
            "Order management",
            "Table management",
            "Employee management",
            "Kitchen management",
            "Invoice management",
            "Dashboard and reports"
        ],
        maxUsers: 50,
        isTrialPlan: false,
        isActive: true
    }
];

const seedSubscriptionPlans = async () => {
    try {
        await connectDB();

        for (const planData of defaultPlans) {
            const existingPlan = await SubscriptionPlan.findOne({
                name: planData.name
            });

            if (existingPlan) {
                console.log(`Plan already exists: ${planData.name}`);
                continue;
            }

            await SubscriptionPlan.create(planData);

            console.log(`Plan created: ${planData.name}`);
        }

        console.log("Default subscription plans seed completed.");
    } catch (error) {
        console.error("Subscription plan seed failed:", error.message);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
};

seedSubscriptionPlans();
