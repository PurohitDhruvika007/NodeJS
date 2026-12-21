
import mongoose from "mongoose";
import dotenv from "dotenv";

import connectDB from "../config/db.js";
import SuperAdmin from "../models/SuperAdmin.js";

dotenv.config();

const createDefaultSuperAdmin = async () => {
    try {
        const { SUPER_ADMIN_NAME, SUPER_ADMIN_EMAIL, SUPER_ADMIN_PASSWORD } =
            process.env;

        if (
            !SUPER_ADMIN_NAME ||
            !SUPER_ADMIN_EMAIL ||
            !SUPER_ADMIN_PASSWORD
        ) {
            throw new Error(
                "Please configure SUPER_ADMIN_NAME, SUPER_ADMIN_EMAIL and SUPER_ADMIN_PASSWORD in your .env file."
            );
        }

        if (SUPER_ADMIN_PASSWORD.length < 8) {
            throw new Error(
                "Super Admin password must contain at least 8 characters."
            );
        }

        await connectDB();

        const email = SUPER_ADMIN_EMAIL.trim().toLowerCase();

        const existingAdmin = await SuperAdmin.findOne({ email });

        if (existingAdmin) {
            console.log("Default Super Admin already exists.");
            return;
        }

        await SuperAdmin.create({
            name: SUPER_ADMIN_NAME.trim(),
            email,
            password: SUPER_ADMIN_PASSWORD,
            isActive: true
        });

        console.log("Default Super Admin created successfully.");
    } catch (error) {
        console.error("Super Admin seed error:", error.message);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
};

createDefaultSuperAdmin();
