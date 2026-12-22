
import "dotenv/config";
import mongoose from "mongoose";
import connectDB from "../config/db.js";

const COLLECTIONS = [
    "users",
    "categories",
    "dishes",
    "tables",
    "orders",
    "payments",
    "invoices",
    "waitinglists",
    "advertisements",
    "notifications",
    "restaurantsettings",
    "subscriptionpayments"
];

const getId = (value) => {
    if (!value) return "NULL";
    if (typeof value === "object" && value._id) {
        return value._id.toString();
    }
    return value.toString();
};

const runAudit = async () => {
    try {
        await connectDB();

        const db = mongoose.connection.db;

        const restaurants = await db
            .collection("restaurants")
            .find({})
            .project({ restaurantName: 1, name: 1 })
            .toArray();

        console.log("\n========== RESTAURANTS ==========");

        restaurants.forEach((restaurant) => {
            console.log({
                id: restaurant._id.toString(),
                name: restaurant.restaurantName || restaurant.name
            });
        });

        console.log("\n========== TENANT DATA AUDIT ==========");

        for (const collectionName of COLLECTIONS) {
            const collection = db.collection(collectionName);

            const total = await collection.countDocuments({});
            const linked = await collection.countDocuments({
                restaurant: { $exists: true, $ne: null }
            });
            const missing = await collection.countDocuments({
                $or: [
                    { restaurant: { $exists: false } },
                    { restaurant: null }
                ]
            });

            console.log(`\n--- ${collectionName.toUpperCase()} ---`);
            console.log({
                totalRecords: total,
                linkedToRestaurant: linked,
                missingRestaurant: missing
            });

            if (missing > 0) {
                const samples = await collection
                    .find({
                        $or: [
                            { restaurant: { $exists: false } },
                            { restaurant: null }
                        ]
                    })
                    .limit(5)
                    .toArray();

                console.log("Missing restaurant samples:");

                samples.forEach((doc) => {
                    console.log({
                        _id: getId(doc._id),
                        name: doc.name || doc.title || doc.orderId ||
                            doc.invoiceNumber || doc.paymentId ||
                            doc.tokenNumber || doc.tableNumber || null,
                        employee: getId(doc.employee),
                        table: getId(doc.table),
                        order: getId(doc.order),
                        category: getId(doc.category),
                        dish: getId(doc.dish),
                        recipient: getId(doc.recipient),
                        createdBy: getId(doc.createdBy),
                        addedBy: getId(doc.addedBy)
                    });
                });
            }

            for (const restaurant of restaurants) {
                const count = await collection.countDocuments({
                    restaurant: restaurant._id
                });

                if (count > 0) {
                    console.log(
                        `${restaurant.restaurantName || restaurant.name}: ${count}`
                    );
                }
            }
        }

        console.log("\n========== AUDIT COMPLETED ==========");
        console.log("No database records were modified.");
    } catch (error) {
        console.error("Tenant audit failed:", error);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
};

runAudit();
