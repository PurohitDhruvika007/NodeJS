
import "dotenv/config";
import mongoose from "mongoose";

import connectDB from "../config/db.js";
import Restaurant from "../models/Restaurant.js";
import RestaurantSettings from "../models/RestaurantSettings.js";
import User from "../models/User.js";
import Category from "../models/Category.js";

const migrateCategories = async () => {
    try {
        await connectDB();

        const restaurant = await Restaurant.findOne({
            restaurantName: "Signature Restaurant"
        });

        if (!restaurant) {
            throw new Error("Signature Restaurant not found.");
        }

        const settings = await RestaurantSettings.findOne({
            name: "Signature Restaurant"
        });

        if (!settings) {
            throw new Error("Signature Restaurant settings not found.");
        }

        // Find the existing Signature Manager.
        let manager = null;

        if (settings.email) {
            manager = await User.findOne({
                email: settings.email.toLowerCase().trim(),
                role: "Manager"
            });
        }

        if (!manager) {
            const unlinkedManagers = await User.find({
                role: "Manager",
                $or: [
                    { restaurant: null },
                    { restaurant: { $exists: false } }
                ]
            });

            if (unlinkedManagers.length !== 1) {
                throw new Error(
                    `Cannot safely identify Signature Manager. Found ${unlinkedManagers.length} unlinked Managers.`
                );
            }

            manager = unlinkedManagers[0];
        }

        if (
            manager.restaurant &&
            manager.restaurant.toString() !== restaurant._id.toString()
        ) {
            throw new Error(
                "Manager is already linked to another restaurant."
            );
        }

        if (
            settings.restaurant &&
            settings.restaurant.toString() !== restaurant._id.toString()
        ) {
            throw new Error(
                "Signature settings are already linked to another restaurant."
            );
        }

        console.log("Signature Restaurant:", restaurant._id.toString());
        console.log("Signature Manager:", manager.email);

        // Link old Signature records.
        settings.restaurant = restaurant._id;
        await settings.save();

        manager.restaurant = restaurant._id;
        await manager.save();

        console.log("Signature settings linked.");
        console.log("Signature Manager linked.");

        // Remove old global unique index.
        const indexes = await Category.collection.indexes();

        const oldIndex = indexes.find(
            (index) =>
                index.name === "name_1" &&
                index.unique === true
        );

        if (oldIndex) {
            await Category.collection.dropIndex("name_1");
            console.log("Old category unique index removed.");
        }

        // Assign legacy categories to Signature only.
        const result = await Category.updateMany(
            {
                $or: [
                    { restaurant: null },
                    { restaurant: { $exists: false } }
                ]
            },
            {
                $set: {
                    restaurant: restaurant._id
                }
            }
        );

        console.log(
            "Existing categories assigned:",
            result.modifiedCount
        );

        await Category.collection.createIndex(
            { restaurant: 1, name: 1 },
            { unique: true }
        );

        console.log("Restaurant-wise category index created.");

        console.log(
            "Signature categories:",
            await Category.countDocuments({
                restaurant: restaurant._id
            })
        );

        console.log(
            "My Restaurant categories:",
            await Category.countDocuments({
                restaurant: new mongoose.Types.ObjectId(
                    "6b2a4d8411489f46da94e71c"
                )
            })
        );

        console.log("Migration completed successfully.");
    } catch (error) {
        console.error("Migration failed:", error.message);
        process.exitCode = 1;
    } finally {
        await mongoose.connection.close();
    }
};

migrateCategories();
