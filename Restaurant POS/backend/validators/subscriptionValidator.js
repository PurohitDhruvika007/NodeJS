
import { body } from "express-validator";

import validate from "../middleware/validateMiddleware.js";

export const createSubscriptionPlanValidator = [
    body("name")
        .trim()
        .notEmpty()
        .withMessage("Plan name is required.")
        .isLength({ min: 2, max: 100 })
        .withMessage("Plan name must be between 2 and 100 characters."),

    body("description")
        .optional()
        .isString()
        .withMessage("Description must be text.")
        .trim(),

    body("durationMonths")
        .isInt({ min: 0, max: 12 })
        .withMessage("Duration must be 0, 3, 6 or 12 months.")
        .custom(value => [0, 3, 6, 12].includes(Number(value))),

    body("trialDays")
        .optional()
        .isInt({ min: 0 })
        .withMessage("Trial days cannot be negative."),

    body("price")
        .isFloat({ min: 0 })
        .withMessage("Price must be a valid non-negative amount."),

    body("currency")
        .optional()
        .isString()
        .isLength({ min: 3, max: 3 })
        .withMessage("Currency must be a 3-letter code."),

    body("features")
        .optional()
        .isArray()
        .withMessage("Features must be an array."),

    body("features.*")
        .optional()
        .isString()
        .withMessage("Each feature must be text."),

    body("maxUsers")
        .optional()
        .isInt({ min: 0 })
        .withMessage("Maximum users cannot be negative."),

    body("isTrialPlan")
        .optional()
        .isBoolean()
        .withMessage("isTrialPlan must be true or false."),

    validate
];

export const updateSubscriptionPlanValidator = [
    body("name")
        .optional()
        .trim()
        .isLength({ min: 2, max: 100 })
        .withMessage("Plan name must be between 2 and 100 characters."),

    body("description")
        .optional()
        .isString()
        .withMessage("Description must be text.")
        .trim(),

    body("durationMonths")
        .optional()
        .isInt({ min: 0, max: 12 })
        .withMessage("Duration must be 0, 3, 6 or 12 months.")
        .custom(value => [0, 3, 6, 12].includes(Number(value))),

    body("trialDays")
        .optional()
        .isInt({ min: 0 })
        .withMessage("Trial days cannot be negative."),

    body("price")
        .optional()
        .isFloat({ min: 0 })
        .withMessage("Price must be a valid non-negative amount."),

    body("currency")
        .optional()
        .isString()
        .isLength({ min: 3, max: 3 })
        .withMessage("Currency must be a 3-letter code."),

    body("features")
        .optional()
        .isArray()
        .withMessage("Features must be an array."),

    body("features.*")
        .optional()
        .isString()
        .withMessage("Each feature must be text."),

    body("maxUsers")
        .optional()
        .isInt({ min: 0 })
        .withMessage("Maximum users cannot be negative."),

    body("isTrialPlan")
        .optional()
        .isBoolean()
        .withMessage("isTrialPlan must be true or false."),

    body("isActive")
        .optional()
        .isBoolean()
        .withMessage("isActive must be true or false."),

    validate
];

export const createSubscriptionValidator = [
    body("restaurantId")
        .notEmpty()
        .withMessage("Restaurant ID is required.")
        .isMongoId()
        .withMessage("Invalid restaurant ID."),

    body("planId")
        .notEmpty()
        .withMessage("Plan ID is required.")
        .isMongoId()
        .withMessage("Invalid subscription plan ID."),

    validate
];

export const updateSubscriptionStatusValidator = [
    body("status")
        .notEmpty()
        .withMessage("Subscription status is required.")
        .isIn([
            "Pending",
            "Trial",
            "Active",
            "Expired",
            "Cancelled",
            "Suspended"
        ])
        .withMessage("Invalid subscription status."),

    validate
];

export const cancelSubscriptionValidator = [
    body("reason")
        .optional()
        .isString()
        .withMessage("Cancellation reason must be text.")
        .trim()
        .isLength({ max: 500 })
        .withMessage("Cancellation reason cannot exceed 500 characters."),

    validate
];
