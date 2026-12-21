
import { body } from "express-validator";

import validate from "../middleware/validateMiddleware.js";

export const createSubscriptionPaymentValidator = [
    body("subscriptionId")
        .notEmpty()
        .withMessage("Subscription ID is required.")
        .isMongoId()
        .withMessage("Invalid subscription ID."),

    body("amount")
        .notEmpty()
        .withMessage("Payment amount is required.")
        .isFloat({ min: 0 })
        .withMessage("Payment amount must be a valid non-negative number."),

    body("paymentMethod")
        .notEmpty()
        .withMessage("Payment method is required.")
        .isIn([
            "UPI",
            "Card",
            "Net Banking",
            "Cash",
            "Other"
        ])
        .withMessage("Invalid payment method."),

    body("transactionId")
        .optional()
        .isString()
        .withMessage("Transaction ID must be text.")
        .trim(),

    body("paymentGateway")
        .optional()
        .isString()
        .withMessage("Payment gateway must be text.")
        .trim(),

    body("status")
        .optional()
        .isIn(["Pending", "Success", "Failed"])
        .withMessage("Invalid payment status."),

    body("notes")
        .optional()
        .isString()
        .withMessage("Notes must be text.")
        .trim()
        .isLength({ max: 500 })
        .withMessage("Notes cannot exceed 500 characters."),

    validate
];

export const updateSubscriptionPaymentStatusValidator = [
    body("status")
        .notEmpty()
        .withMessage("Payment status is required.")
        .isIn(["Pending", "Success", "Failed", "Refunded"])
        .withMessage("Invalid payment status."),

    body("transactionId")
        .optional()
        .isString()
        .withMessage("Transaction ID must be text.")
        .trim(),

    body("notes")
        .optional()
        .isString()
        .withMessage("Notes must be text.")
        .trim()
        .isLength({ max: 500 })
        .withMessage("Notes cannot exceed 500 characters."),

    validate
];
