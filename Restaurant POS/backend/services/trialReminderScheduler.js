
import Subscription from "../models/Subscription.js";
import Restaurant from "../models/Restaurant.js";
import User from "../models/User.js";
import Notification from "../models/Notification.js";

const DAY_IN_MS = 24 * 60 * 60 * 1000;

const createTrialReminder = async (subscription, restaurant, daysBeforeExpiry) => {
    const reminderDetails = {
        2: {
            title: "Your free trial ends in 2 days",
            message: `Your 14-day free trial for ${restaurant.restaurantName} will end in 2 days. Complete your subscription payment after the trial to continue using Restaurant POS.`
        },
        1: {
            title: "Your free trial ends tomorrow",
            message: `Your free trial for ${restaurant.restaurantName} ends tomorrow. Get ready to activate your selected subscription plan.`
        },
        0: {
            title: "Your free trial has expired",
            message: `Your free trial for ${restaurant.restaurantName} has expired. Complete your subscription payment to restore Restaurant POS access.`
        }
    };

    const reminder = reminderDetails[daysBeforeExpiry];

    if (!reminder) return;

    const managers = await User.find({
        restaurant: restaurant._id,
        role: "Manager",
        isActive: true
    }).select("_id");

    for (const manager of managers) {
        const alreadyExists = await Notification.exists({
            recipient: manager._id,
            relatedId: subscription._id,
            type: "System",
            title: reminder.title
        });

        if (alreadyExists) continue;

        await Notification.create({
            recipient: manager._id,
            title: reminder.title,
            message: reminder.message,
            type: "System",
            relatedId: subscription._id
        });
    }
};

export const checkTrialReminders = async () => {
    try {
        const now = new Date();

        const subscriptions = await Subscription.find({
            status: { $in: ["Trial", "Expired"] },
            endDate: { $lte: now }
        });

        // Also include trials that are approaching expiry.
        const upcomingTrials = await Subscription.find({
            status: "Trial",
            endDate: {
                $gt: now,
                $lte: new Date(now.getTime() + 2 * DAY_IN_MS)
            }
        });

        const allSubscriptions = [
            ...subscriptions,
            ...upcomingTrials
        ];

        for (const subscription of allSubscriptions) {
            const restaurant = await Restaurant.findById(
                subscription.restaurant
            );

            if (!restaurant) continue;

            const endDate = new Date(subscription.endDate);

            const reminderSchedule = [
                {
                    days: 2,
                    date: new Date(endDate.getTime() - 2 * DAY_IN_MS)
                },
                {
                    days: 1,
                    date: new Date(endDate.getTime() - DAY_IN_MS)
                },
                {
                    days: 0,
                    date: endDate
                }
            ];

            for (const reminder of reminderSchedule) {
                if (now >= reminder.date) {
                    await createTrialReminder(
                        subscription,
                        restaurant,
                        reminder.days
                    );
                }
            }

            if (
                subscription.status === "Trial" &&
                endDate <= now
            ) {
                subscription.status = "Expired";
                await subscription.save();
            }
        }

        console.log("Trial reminder check completed.");
    } catch (error) {
        console.error(
            "Trial reminder scheduler error:",
            error.message
        );
    }
};

let schedulerInterval = null;

export const startTrialReminderScheduler = () => {
    if (schedulerInterval) return;

    console.log("Trial reminder scheduler started.");

    checkTrialReminders();

    schedulerInterval = setInterval(() => {
        checkTrialReminders();
    }, 60 * 60 * 1000);
};
