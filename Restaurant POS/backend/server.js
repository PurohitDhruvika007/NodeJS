
import "dotenv/config";

import app from "./app.js";
import connectDB from "./config/db.js";
import {
    startTrialReminderScheduler
} from "./services/trialReminderScheduler.js";

const PORT = process.env.PORT || 5000;

const startServer = async () => {
    try {
        await connectDB();

        startTrialReminderScheduler();

        app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });
    } catch (error) {
        console.error("Server startup failed:", error.message);
        process.exit(1);
    }
};

startServer();
