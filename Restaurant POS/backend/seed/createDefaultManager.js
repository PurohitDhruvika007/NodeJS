
import dotenv from "dotenv";
dotenv.config();

import mongoose from "mongoose";
import connectDB from "../config/db.js";
import User from "../models/User.js";

const createDefaultManager = async () => {
    try {
        await connectDB();

        const email = process.env.DEFAULT_MANAGER_EMAIL?.toLowerCase().trim();
        const password = process.env.DEFAULT_MANAGER_PASSWORD;
        const name = process.env.DEFAULT_MANAGER_NAME;
        const phone = process.env.DEFAULT_MANAGER_PHONE;

        if (!email || !password || !name || !phone) {
            throw new Error("Please configure all default manager details in .env");
        }

        const existingManager = await User.findOne({ email });

        if (existingManager) {
            console.log("Default manager already exists.");
            return;
        }

        await User.create({
            name,
            email,
            password,
            phone,
            role: "Manager",
            isActive: true,
            isDefaultManager: true
        });

        console.log("Default manager created successfully.");
        console.log(`Manager Email: ${email}`);
    } catch (error) {
        console.error("Seed Error:", error.message);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
};

createDefaultManager();
