
import mongoose from "mongoose";
import dotenv from "dotenv";
import readline from "readline";
import connectDB from "../config/db.js";
import SuperAdmin from "../models/SuperAdmin.js";

dotenv.config();

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

const ask = (question) =>
    new Promise((resolve) => rl.question(question, resolve));

const resetSuperAdminPassword = async () => {
    try {
        const email = "admin@gmail.com";

        const password = await ask("Enter new Super Admin password: ");
        const confirmPassword = await ask("Confirm new password: ");

        if (password.length < 8) {
            throw new Error("Password must contain at least 8 characters.");
        }

        if (password !== confirmPassword) {
            throw new Error("Passwords do not match.");
        }

        await connectDB();

        const admin = await SuperAdmin.findOne({ email }).select("+password");

        if (!admin) {
            throw new Error(`Super Admin not found: ${email}`);
        }

        admin.password = password;
        admin.isActive = true;

        await admin.save();

        console.log("\nSuper Admin password reset successfully.");
        console.log("Email:", email);
    } catch (error) {
        console.error("\nPassword reset failed:", error.message);
        process.exitCode = 1;
    } finally {
        rl.close();
        await mongoose.disconnect();
    }
};

resetSuperAdminPassword();
