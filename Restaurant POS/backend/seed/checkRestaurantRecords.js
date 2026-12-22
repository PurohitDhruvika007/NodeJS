import "dotenv/config";
import mongoose from "mongoose";

import connectDB from "../config/db.js";
import Restaurant from "../models/Restaurant.js";
import RestaurantSettings from "../models/RestaurantSettings.js";
import User from "../models/User.js";

const checkRecords = async () => {
    try {
        await connectDB();

        const restaurants = await Restaurant.find().lean();
        const settings = await RestaurantSettings.find().lean();
        const managers = await User.find({
            role: "Manager"
        }).select("name role restaurant").lean();

        console.log("\n========== RESTAURANTS ==========");

        for (const restaurant of restaurants) {
            console.log({
                id: restaurant._id.toString(),
                name: restaurant.restaurantName,
                status: restaurant.status
            });
        }

        console.log("\n========== RESTAURANT SETTINGS ==========");

        for (const setting of settings) {
            console.log({
                id: setting._id.toString(),
                name: setting.name,
                restaurantId: setting.restaurant?.toString()
            });
        }

        console.log("\n========== MANAGERS ==========");

        for (const manager of managers) {
            console.log({
                name: manager.name,
                restaurantId: manager.restaurant?.toString() || null
            });
        }

        console.log("\n========== CHECK COMPLETED ==========");
    } catch (error) {
        console.error("Check failed:", error.message);
        process.exitCode = 1;
    } finally {
        await mongoose.connection.close();
    }
};

checkRecords();