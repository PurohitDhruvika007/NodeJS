
import { body } from "express-validator";
import validate from "../middleware/validateMiddleware.js";

const validNotificationTypes = [
    "Restaurant",
    "Subscription",
    "Payment",
    "System",
    "Other"
];

export const createSuperAdminNotificationValidator = [
    body("title")
        .trim()
        .notEmpty()
        .withMessage("Notification title is required")
        .isLength({ min: 2, max: 100 })
        .withMessage("Title must be between 2 and 100 characters"),

    body("message")
        .trim()
        .notEmpty()
        .withMessage("Notification message is required")
        .isLength({ min: 2, max: 1000 })
        .withMessage("Message must be between 2 and 1000 characters"),

    body("type")
        .optional()
        .isIn(validNotificationTypes)
        .withMessage("Invalid notification type"),

    body("restaurant")
        .optional({ nullable: true, checkFalsy: true })
        .isMongoId()
        .withMessage("Invalid restaurant ID"),

    validate
];

export default createSuperAdminNotificationValidator;
