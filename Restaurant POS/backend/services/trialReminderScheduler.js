
import Subscription from "../models/Subscription.js";
import Restaurant from "../models/Restaurant.js";
import User from "../models/User.js";
import Notification from "../models/Notification.js";
import SuperAdminNotification from "../models/SuperAdminNotification.js";

const DAY_IN_MS = 24 * 60 * 60 * 1000;
const CHECK_INTERVAL = 60 * 60 * 1000;

const getReminderDetails = (restaurant, days) => {
    const name = restaurant.restaurantName || "Your restaurant";

    const details = {
        2: {
            managerTitle: "Subscription expires in 2 days",
            managerMessage: `Your subscription for ${name} will expire in 2 days. Please prepare your renewal to avoid interruption.`,
            adminTitle: "Subscription expires in 2 days",
            adminMessage: `${name}'s subscription will expire in 2 days.`
        },
        1: {
            managerTitle: "Subscription expires tomorrow",
            managerMessage: `Your subscription for ${name} expires tomorrow. Please renew it to continue using Restaurant POS.`,
            adminTitle: "Subscription expires tomorrow",
            adminMessage: `${name}'s subscription expires tomorrow.`
        },
        0: {
            managerTitle: "Subscription expired",
            managerMessage: `Your subscription for ${name} has expired. POS access is paused. Please renew your subscription to continue.`,
            adminTitle: "Restaurant subscription expired",
            adminMessage: `${name}'s subscription has expired. POS access is restricted until renewal.`
        }
    };

    return details[days] || null;
};

// --------------------------------------------------
// MANAGER NOTIFICATION
// --------------------------------------------------

const notifyManagers = async ({
    subscription,
    restaurant,
    days
}) => {
    const details = getReminderDetails(restaurant, days);

    if (!details) return;

    const managers = await User.find({
        restaurant: restaurant._id,
        role: "Manager",
        isActive: true
    }).select("_id");

    for (const manager of managers) {
        const alreadyExists = await Notification.exists({
            restaurant: restaurant._id,
            recipient: manager._id,
            relatedId: subscription._id,
            type: "System",
            title: details.managerTitle
        });

        if (alreadyExists) continue;

        await Notification.create({
            restaurant: restaurant._id,
            recipient: manager._id,
            title: details.managerTitle,
            message: details.managerMessage,
            type: "System",
            relatedId: subscription._id
        });
    }
};

// --------------------------------------------------
// SUPER ADMIN NOTIFICATION
// --------------------------------------------------

const notifySuperAdmin = async ({
    subscription,
    restaurant,
    days
}) => {
    const details = getReminderDetails(restaurant, days);

    if (!details) return;

    const alreadyExists = await SuperAdminNotification.exists({
        restaurant: restaurant._id,
        relatedId: subscription._id,
        type: "Subscription",
        title: details.adminTitle
    });

    if (alreadyExists) return;

    await SuperAdminNotification.create({
        title: details.adminTitle,
        message: details.adminMessage,
        type: "Subscription",
        restaurant: restaurant._id,
        relatedId: subscription._id
    });
};

// --------------------------------------------------
// SEND BOTH NOTIFICATIONS
// --------------------------------------------------

const sendSubscriptionNotification = async ({
    subscription,
    restaurant,
    days
}) => {
    await Promise.all([
        notifyManagers({
            subscription,
            restaurant,
            days
        }),
        notifySuperAdmin({
            subscription,
            restaurant,
            days
        })
    ]);
};

// --------------------------------------------------
// PROCESS SUBSCRIPTION
// --------------------------------------------------

const processSubscription = async (subscription) => {
    const restaurant = await Restaurant.findById(
        subscription.restaurant
    );

    if (!restaurant) {
        console.warn(
            `Restaurant not found for subscription ${subscription._id}`
        );
        return;
    }

    if (!subscription.endDate) return;

    const endDate = new Date(subscription.endDate);

    if (Number.isNaN(endDate.getTime())) {
        console.warn(
            `Invalid subscription end date: ${subscription._id}`
        );
        return;
    }

    const now = new Date();
    const remainingTime = endDate.getTime() - now.getTime();

    // Expired subscription
    if (remainingTime <= 0) {
        if (
            ["Trial", "Active"].includes(subscription.status)
        ) {
            subscription.status = "Expired";
            await subscription.save();

            console.log(
                `Subscription expired: ${subscription._id}`
            );
        }

        await sendSubscriptionNotification({
            subscription,
            restaurant,
            days: 0
        });

        return;
    }

    // Do not send reminders for inactive subscription states.
    if (!["Trial", "Active"].includes(subscription.status)) {
        return;
    }

    const daysRemaining = Math.ceil(
        remainingTime / DAY_IN_MS
    );

    if (daysRemaining === 2 || daysRemaining === 1) {
        await sendSubscriptionNotification({
            subscription,
            restaurant,
            days: daysRemaining
        });
    }
};

// --------------------------------------------------
// CHECK ALL SUBSCRIPTIONS
// --------------------------------------------------

export const checkTrialReminders = async () => {
    const subscriptions = await Subscription.find({
        status: {
            $in: ["Trial", "Active", "Expired"]
        }
    });

    for (const subscription of subscriptions) {
        try {
            await processSubscription(subscription);
        } catch (error) {
            console.error(
                `Subscription processing failed (${subscription._id}):`,
                error.message
            );
        }
    }

    console.log(
        `Subscription reminder check completed. Checked: ${subscriptions.length}`
    );
};

// --------------------------------------------------
// START SCHEDULER
// --------------------------------------------------

let schedulerInterval = null;
let schedulerRunning = false;

export const startTrialReminderScheduler = () => {
    if (schedulerInterval) return;

    console.log("Subscription reminder scheduler started.");

    const runScheduler = async () => {
        if (schedulerRunning) return;

        schedulerRunning = true;

        try {
            await checkTrialReminders();
        } catch (error) {
            console.error(
                "Subscription scheduler error:",
                error.message
            );
        } finally {
            schedulerRunning = false;
        }
    };

    // Run immediately after server startup.
    runScheduler();

    // Run every hour.
    schedulerInterval = setInterval(
        runScheduler,
        CHECK_INTERVAL
    );
};
