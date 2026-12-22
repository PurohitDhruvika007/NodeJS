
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

const sameId = (a, b) =>
    a && b && a.toString() === b.toString();

const getId = (value) => {
    if (!value) return null;
    return value._id || value;
};

const getRelatedTenant = async (db, collection, id) => {
    if (!id) return null;

    const record = await db.collection(collection).findOne({
        _id: getId(id)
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

    const result = await db.collection(collectionName).updateMany(
        {
            ...filter,
            $or: [
                { restaurant: { $exists: false } },
                { restaurant: null }
            ]
        },
        {
            $set: { restaurant: restaurantId }
        }
    );

    console.log(
        `${APPLY ? "UPDATED" : "WOULD UPDATE"}: ${label}: ${result.modifiedCount}`
    );

    return result.modifiedCount;
};

const runMigration = async () => {
    try {
        await connectDB();

        const db = mongoose.connection.db;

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
        console.log(APPLY ? "APPLY MODE" : "DRY RUN - NO DATABASE CHANGES");

        console.log("\nSignature Restaurant:", SIGNATURE_ID.toString());
        console.log("My Restaurant:", MY_RESTAURANT_ID.toString());

        let total = 0;

        // 1. Link legacy users only when they have no tenant.
        const users = await db.collection("users").find({
            $or: [
                { restaurant: { $exists: false } },
                { restaurant: null }
            ]
        }).toArray();

        for (const user of users) {
            if (user.role === "SuperAdmin") {
                console.log(`SKIPPED USER: ${user.name} - SuperAdmin`);
                continue;
            }

            if (user._id.toString() === "6b193544eec1608554ae3a51") {
                console.log("SKIPPED USER: Super Admin account");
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

        // 2. Categories already contain restaurant IDs.
        // Derive dishes from their category.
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
                console.log(`SKIPPED DISH: ${dish.name} - category tenant missing`);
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

        // 3. Legacy tables: only assign tables created before
        // My Restaurant registration. Existing tenant values are untouched.
        const tables = await db.collection("tables").find({
            $or: [
                { restaurant: { $exists: false } },
                { restaurant: null }
            ]
        }).toArray();

        for (const table of tables) {
            if (table._id.getTimestamp() >= myRestaurant._id.getTimestamp()) {
                console.log(`SKIPPED TABLE: ${table.tableNumber} - newer record`);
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

        // 4. Legacy orders: resolve tenant from employee, table and dishes.
        const orders = await db.collection("orders").find({
            $or: [
                { restaurant: { $exists: false } },
                { restaurant: null }
            ]
        }).toArray();

        for (const order of orders) {
            const tenantIds = [];

            const employeeTenant = await getRelatedTenant(
                db, "users", order.employee
            );

            const tableTenant = await getRelatedTenant(
                db, "tables", order.table
            );

            if (employeeTenant) tenantIds.push(employeeTenant);
            if (tableTenant) tenantIds.push(tableTenant);

            for (const item of order.items || []) {
                const dishTenant = await getRelatedTenant(
                    db, "dishes", item.dish
                );

                if (dishTenant) tenantIds.push(dishTenant);
            }

            const uniqueTenants = [
                ...new Map(
                    tenantIds.map(id => [id.toString(), id])
                ).values()
            ];

            if (
                uniqueTenants.length !== 1 ||
                !sameId(uniqueTenants[0], SIGNATURE_ID)
            ) {
                console.log(`SKIPPED ORDER: ${order.orderId} - ambiguous tenant`);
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

        // 5. Payments inherit tenant from their order.
        const payments = await db.collection("payments").find({
            $or: [
                { restaurant: { $exists: false } },
                { restaurant: null }
            ]
        }).toArray();

        for (const payment of payments) {
            const tenant = await getRelatedTenant(
                db, "orders", payment.order
            );

            if (!sameId(tenant, SIGNATURE_ID)) {
                console.log(`SKIPPED PAYMENT: ${payment.paymentId}`);
                continue;
            }

            total += await assignIfMissing(
                db,
                "payments",
                { _id: payment._id },
                tenant,
                `Payment ${payment.paymentId}`
            );
        }

        // 6. Invoices inherit tenant from their order.
        const invoices = await db.collection("invoices").find({
            $or: [
                { restaurant: { $exists: false } },
                { restaurant: null }
            ]
        }).toArray();

        for (const invoice of invoices) {
            const tenant = await getRelatedTenant(
                db, "orders", invoice.order
            );

            if (!sameId(tenant, SIGNATURE_ID)) {
                console.log(`SKIPPED INVOICE: ${invoice.invoiceNumber}`);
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

        // 7. Waiting list: resolve using its creator and table.
        const waitingEntries = await db.collection("waitinglists").find({
            $or: [
                { restaurant: { $exists: false } },
                { restaurant: null }
            ]
        }).toArray();

        for (const entry of waitingEntries) {
            const creatorTenant = await getRelatedTenant(
                db, "users", entry.addedBy
            );

            const tableTenant = await getRelatedTenant(
                db, "tables", entry.table
            );

            const tenants = [creatorTenant, tableTenant].filter(Boolean);

            const unique = [
                ...new Map(tenants.map(id => [id.toString(), id])).values()
            ];

            if (
                unique.length !== 1 ||
                !sameId(unique[0], SIGNATURE_ID)
            ) {
                console.log(`SKIPPED WAITING LIST: ${entry.tokenNumber}`);
                continue;
            }

            total += await assignIfMissing(
                db,
                "waitinglists",
                { _id: entry._id },
                unique[0],
                `Waiting list ${entry.tokenNumber}`
            );
        }

        // 8. Notifications: inherit tenant from recipient.
        const notifications = await db.collection("notifications").find({
            $or: [
                { restaurant: { $exists: false } },
                { restaurant: null }
            ]
        }).toArray();

        for (const notification of notifications) {
            const tenant = await getRelatedTenant(
                db, "users", notification.recipient
            );

            if (!sameId(tenant, SIGNATURE_ID)) {
                console.log(`SKIPPED NOTIFICATION: ${notification._id}`);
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

        // 9. Advertisements need explicit ownership verification.
        const ads = await db.collection("advertisements").countDocuments({
            $or: [
                { restaurant: { $exists: false } },
                { restaurant: null }
            ]
        });

        console.log("\nAdvertisements requiring manual ownership review:", ads);

        // 10. Link only the known legacy Signature settings document.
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
        console.log("Total records updated / planned:", total);
        console.log("Advertisements left for review:", ads);
        console.log("Migration process completed.");
    } catch (error) {
        console.error("\nMigration failed:", error.message);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
};

runMigration();
