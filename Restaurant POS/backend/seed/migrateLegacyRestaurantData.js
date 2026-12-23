
import "dotenv/config";
import mongoose from "mongoose";
import connectDB from "../config/db.js";

const SIGNATURE_ID = new mongoose.Types.ObjectId(
    "6b291ba2ad74eb1d8dff2f38"
);

const MY_RESTAURANT_ID = new mongoose.Types.ObjectId(
    "6b2a4d8411489f46da94e71c"
);

const APPLY = process.argv.includes("--apply");

const LEGACY_SUPER_ADMIN_ID = "6b193544eec1608554ae3a51";

const sameId = (a, b) => {
    if (!a || !b) return false;

    return a.toString() === b.toString();
};

const getId = (value) => {
    if (!value) return null;

    const id = value._id || value;

    if (id instanceof mongoose.Types.ObjectId) {
        return id;
    }

    if (mongoose.Types.ObjectId.isValid(id)) {
        return new mongoose.Types.ObjectId(id);
    }

    return id;
};

const getRelatedTenant = async (db, collection, id) => {
    const relatedId = getId(id);

    if (!relatedId) return null;

    const record = await db.collection(collection).findOne({
        _id: relatedId
    });

    return record?.restaurant || null;
};

const assignIfMissing = async (
    db,
    collectionName,
    filter,
    restaurantId,
    label
) => {
    if (!restaurantId) {
        console.log(`SKIPPED: ${label} - tenant not resolved`);
        return 0;
    }

    const missingTenantFilter = {
        ...filter,
        $or: [
            { restaurant: { $exists: false } },
            { restaurant: null }
        ]
    };

    // DRY RUN: Read-only operation. Never update database.
    if (!APPLY) {
        const count = await db.collection(collectionName)
            .countDocuments(missingTenantFilter);

        console.log(`WOULD UPDATE: ${label}: ${count}`);

        return count;
    }

    // APPLY MODE: Only update records with missing tenant.
    const result = await db.collection(collectionName).updateMany(
        missingTenantFilter,
        {
            $set: {
                restaurant: getId(restaurantId)
            }
        }
    );

    console.log(`UPDATED: ${label}: ${result.modifiedCount}`);

    return result.modifiedCount;
};

const getUniqueTenants = (tenantIds) => {
    const validIds = tenantIds.filter(Boolean);

    return [
        ...new Map(
            validIds.map(id => [
                id.toString(),
                getId(id)
            ])
        ).values()
    ];
};

const runMigration = async () => {
    try {
        await connectDB();

        const db = mongoose.connection.db;

        if (!db) {
            throw new Error("MongoDB database connection not available.");
        }

        const signature = await db.collection("restaurants").findOne({
            _id: SIGNATURE_ID,
            restaurantName: "Signature Restaurant"
        });

        const myRestaurant = await db.collection("restaurants").findOne({
            _id: MY_RESTAURANT_ID,
            restaurantName: "My Restaurant"
        });

        if (!signature || !myRestaurant) {
            throw new Error(
                "Restaurant verification failed. Migration stopped."
            );
        }

        console.log("\n========== MIGRATION MODE ==========");
        console.log(
            APPLY
                ? "APPLY MODE - DATABASE CHANGES ENABLED"
                : "DRY RUN - READ ONLY, NO DATABASE CHANGES"
        );

        console.log(
            "\nSignature Restaurant:",
            SIGNATURE_ID.toString()
        );

        console.log(
            "My Restaurant:",
            MY_RESTAURANT_ID.toString()
        );

        let total = 0;

        // 1. USERS
        const users = await db.collection("users").find({
            $or: [
                { restaurant: { $exists: false } },
                { restaurant: null }
            ]
        }).toArray();

        for (const user of users) {
            if (
                user.role === "SuperAdmin" ||
                sameId(user._id, LEGACY_SUPER_ADMIN_ID)
            ) {
                console.log(
                    `SKIPPED USER: ${user.name || user.email} - Super Admin`
                );
                continue;
            }

            total += await assignIfMissing(
                db,
                "users",
                { _id: user._id },
                SIGNATURE_ID,
                `User ${user.name || user.email}`
            );
        }

        // 2. DISHES - derive tenant from category.
        const dishes = await db.collection("dishes").find({
            $or: [
                { restaurant: { $exists: false } },
                { restaurant: null }
            ]
        }).toArray();

        for (const dish of dishes) {
            const category = await db.collection("categories").findOne({
                _id: getId(dish.category)
            });

            if (!category?.restaurant) {
                console.log(
                    `SKIPPED DISH: ${dish.name} - category tenant missing`
                );
                continue;
            }

            total += await assignIfMissing(
                db,
                "dishes",
                { _id: dish._id },
                category.restaurant,
                `Dish ${dish.name}`
            );
        }

        // 3. TABLES - only legacy records before My Restaurant creation.
        const tables = await db.collection("tables").find({
            $or: [
                { restaurant: { $exists: false } },
                { restaurant: null }
            ]
        }).toArray();

        for (const table of tables) {
            if (
                table._id.getTimestamp() >=
                myRestaurant._id.getTimestamp()
            ) {
                console.log(
                    `SKIPPED TABLE: ${table.tableNumber || table.name} - newer record`
                );
                continue;
            }

            total += await assignIfMissing(
                db,
                "tables",
                { _id: table._id },
                SIGNATURE_ID,
                `Table ${table.tableNumber || table.name}`
            );
        }

        // 4. ORDERS - resolve tenant from employee, table and dishes.
        const orders = await db.collection("orders").find({
            $or: [
                { restaurant: { $exists: false } },
                { restaurant: null }
            ]
        }).toArray();

        for (const order of orders) {
            const tenantIds = [];

            const employeeTenant = await getRelatedTenant(
                db,
                "users",
                order.employee
            );

            const tableTenant = await getRelatedTenant(
                db,
                "tables",
                order.table
            );

            if (employeeTenant) {
                tenantIds.push(employeeTenant);
            }

            if (tableTenant) {
                tenantIds.push(tableTenant);
            }

            for (const item of order.items || []) {
                const dishTenant = await getRelatedTenant(
                    db,
                    "dishes",
                    item.dish
                );

                if (dishTenant) {
                    tenantIds.push(dishTenant);
                }
            }

            const uniqueTenants = getUniqueTenants(tenantIds);

            if (
                uniqueTenants.length !== 1 ||
                !sameId(uniqueTenants[0], SIGNATURE_ID)
            ) {
                console.log(
                    `SKIPPED ORDER: ${order.orderId} - ambiguous tenant`
                );
                continue;
            }

            total += await assignIfMissing(
                db,
                "orders",
                { _id: order._id },
                uniqueTenants[0],
                `Order ${order.orderId}`
            );
        }

        // 5. PAYMENTS - inherit tenant from order.
        const payments = await db.collection("payments").find({
            $or: [
                { restaurant: { $exists: false } },
                { restaurant: null }
            ]
        }).toArray();

        for (const payment of payments) {
            const tenant = await getRelatedTenant(
                db,
                "orders",
                payment.order
            );

            if (!sameId(tenant, SIGNATURE_ID)) {
                console.log(
                    `SKIPPED PAYMENT: ${payment.paymentId || payment._id}`
                );
                continue;
            }

            total += await assignIfMissing(
                db,
                "payments",
                { _id: payment._id },
                tenant,
                `Payment ${payment.paymentId || payment._id}`
            );
        }

        // 6. INVOICES - inherit tenant from order.
        const invoices = await db.collection("invoices").find({
            $or: [
                { restaurant: { $exists: false } },
                { restaurant: null }
            ]
        }).toArray();

        for (const invoice of invoices) {
            const tenant = await getRelatedTenant(
                db,
                "orders",
                invoice.order
            );

            if (!sameId(tenant, SIGNATURE_ID)) {
                console.log(
                    `SKIPPED INVOICE: ${invoice.invoiceNumber}`
                );
                continue;
            }

            total += await assignIfMissing(
                db,
                "invoices",
                { _id: invoice._id },
                tenant,
                `Invoice ${invoice.invoiceNumber}`
            );
        }

        // 7. WAITING LIST - resolve using creator and table.
        const waitingEntries = await db.collection("waitinglists").find({
            $or: [
                { restaurant: { $exists: false } },
                { restaurant: null }
            ]
        }).toArray();

        for (const entry of waitingEntries) {
            const creatorTenant = await getRelatedTenant(
                db,
                "users",
                entry.addedBy
            );

            const tableTenant = await getRelatedTenant(
                db,
                "tables",
                entry.table
            );

            const uniqueTenants = getUniqueTenants([
                creatorTenant,
                tableTenant
            ]);

            if (
                uniqueTenants.length !== 1 ||
                !sameId(uniqueTenants[0], SIGNATURE_ID)
            ) {
                console.log(
                    `SKIPPED WAITING LIST: ${entry.tokenNumber || entry._id}`
                );
                continue;
            }

            total += await assignIfMissing(
                db,
                "waitinglists",
                { _id: entry._id },
                uniqueTenants[0],
                `Waiting list ${entry.tokenNumber || entry._id}`
            );
        }

        // 8. NOTIFICATIONS - inherit tenant from recipient.
        const notifications = await db.collection("notifications").find({
            $or: [
                { restaurant: { $exists: false } },
                { restaurant: null }
            ]
        }).toArray();

        for (const notification of notifications) {
            const tenant = await getRelatedTenant(
                db,
                "users",
                notification.recipient
            );

            if (!sameId(tenant, SIGNATURE_ID)) {
                console.log(
                    `SKIPPED NOTIFICATION: ${notification._id}`
                );
                continue;
            }

            total += await assignIfMissing(
                db,
                "notifications",
                { _id: notification._id },
                tenant,
                `Notification ${notification._id}`
            );
        }

        // 9. ADVERTISEMENTS - never auto-assign without ownership proof.
        const ads = await db.collection("advertisements").countDocuments({
            $or: [
                { restaurant: { $exists: false } },
                { restaurant: null }
            ]
        });

        console.log(
            "\nAdvertisements requiring manual ownership review:",
            ads
        );

        // 10. RESTAURANT SETTINGS - known Signature settings only.
        const settings = await db.collection("restaurantsettings").find({
            name: "Signature Restaurant",
            $or: [
                { restaurant: { $exists: false } },
                { restaurant: null }
            ]
        }).toArray();

        for (const setting of settings) {
            total += await assignIfMissing(
                db,
                "restaurantsettings",
                { _id: setting._id },
                SIGNATURE_ID,
                "Signature Restaurant settings"
            );
        }

        console.log("\n========== MIGRATION SUMMARY ==========");

        console.log("Mode:", APPLY ? "APPLY" : "DRY RUN");

        console.log(
            APPLY
                ? "Total records actually updated:"
                : "Total records that would be updated:",
            total
        );

        console.log(
            "Advertisements left for review:",
            ads
        );

        console.log(
            APPLY
                ? "Migration changes completed."
                : "Dry Run completed. No database changes were made."
        );

    } catch (error) {
        console.error("\nMigration failed:", error);

        process.exitCode = 1;

    } finally {
        if (mongoose.connection.readyState !== 0) {
            await mongoose.disconnect();
        }
    }
};

runMigration();
