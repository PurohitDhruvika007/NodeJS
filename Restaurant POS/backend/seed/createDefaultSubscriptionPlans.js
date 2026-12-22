
import mongoose from "mongoose";
import dotenv from "dotenv";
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
        price: 999,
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
        price: 1799,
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
        price: 2999,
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

const createDefaultSubscriptionPlans = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);

        console.log("MongoDB Connected.");

        for (const planData of defaultPlans) {
            const existingPlan = await SubscriptionPlan.findOne({
                name: planData.name
            });

            if (existingPlan) {
                console.log(
                    `Existing plan preserved: ${existingPlan.name} (₹${existingPlan.price})`
                );

                continue;
            }

            await SubscriptionPlan.create(planData);

            console.log(`Created plan: ${planData.name}`);
        }

        console.log("Subscription plans check completed.");
        console.log(
            "Existing plans and Super Admin custom prices were preserved."
        );
    } catch (error) {
        console.error(
            "Subscription plan setup failed:",
            error.message
        );

        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
};

createDefaultSubscriptionPlans();
