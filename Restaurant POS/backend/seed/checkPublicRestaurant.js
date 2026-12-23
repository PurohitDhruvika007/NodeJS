import mongoose from "mongoose";
import dotenv from "dotenv";

import connectDB from "../config/db.js";
import Restaurant from "../models/Restaurant.js";
import RestaurantSettings from "../models/RestaurantSettings.js";
import Dish from "../models/Dish.js";
import Table from "../models/Table.js";

dotenv.config();

const RESTAURANT_ID = "6b291ba2ad74eb1d8dff2f38";

const checkPublicRestaurant = async () => {
    try {
        await connectDB();

        console.log("\n========== SIGNATURE RESTAURANT CHECK ==========\n");

        const restaurant = await Restaurant.findById(RESTAURANT_ID).lean();

        if (!restaurant) {
            console.log("ERROR: Signature Restaurant record not found.");
            return;
        }

        console.log("RESTAURANT:");
        console.log({
            _id: restaurant._id,
            restaurantName: restaurant.restaurantName,
            status: restaurant.status,
            isActive: restaurant.isActive,
            currentSubscription: restaurant.currentSubscription
        });

        console.log("\nPUBLIC LOOKUP RESULT:");

        const publicRestaurant = await Restaurant.findOne({
            _id: RESTAURANT_ID,
            isActive: true,
            status: "Active"
        }).lean();

        console.log(
            publicRestaurant
                ? "PASS: Restaurant is available for public access."
                : "FAIL: Restaurant does not satisfy public lookup conditions."
        );

        console.log("\nRESTAURANT DATA:");

        console.log({
            settings: await RestaurantSettings.countDocuments({
                restaurant: RESTAURANT_ID
            }),
            dishes: await Dish.countDocuments({
                restaurant: RESTAURANT_ID
            }),
            tables: await Table.countDocuments({
                restaurant: RESTAURANT_ID
            })
        });

        console.log("\n========== CHECK COMPLETED ==========\n");

    } catch (error) {
        console.error("CHECK FAILED:", error);
    } finally {
        await mongoose.disconnect();
        process.exit(0);
    }
};

checkPublicRestaurant();