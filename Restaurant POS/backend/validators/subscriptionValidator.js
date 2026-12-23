
import { body, param } from "express-validator";

// ==========================================
// SUBSCRIPTION PLAN VALIDATORS
// ==========================================

export const createSubscriptionPlanValidator = [
    body("name")
        .trim()
        .notEmpty()
        .withMessage("Plan name is required.")
        .isLength({ max: 100 })
        .withMessage("Plan name cannot exceed 100 characters."),

    body("description")
        .optional()
        .isString()
        .withMessage("Description must be text."),

    body("durationMonths")
        .optional()
        .isInt({ min: 0, max: 12 })
        .withMessage("Duration must be between 0 and 12 months."),

    body("trialDays")
        .optional()
        .isInt({ min: 0 })
        .withMessage("Trial days must be a non-negative number."),

    body("price")
        .notEmpty()
        .withMessage("Plan price is required.")
        .isFloat({ min: 0 })
        .withMessage("Plan price must be zero or a positive number."),

    body("currency")
        .optional()
        .isString()
        .trim()
        .isLength({ min: 3, max: 3 })
        .withMessage("Currency must be a valid 3-letter code."),

    body("features")
        .optional()
        .isArray()
        .withMessage("Features must be an array."),

    body("maxUsers")
        .optional()
        .isInt({ min: 0 })
        .withMessage("Maximum users must be a non-negative number."),

    body("isTrialPlan")
        .optional()
        .isBoolean()
        .withMessage("Trial plan value must be true or false."),

    body("isActive")
        .optional()
        .isBoolean()
        .withMessage("Active status must be true or false.")
];

export const updateSubscriptionPlanValidator = [
    param("id")
        .isMongoId()
        .withMessage("Invalid subscription plan ID."),

    body("name")
        .optional()
        .trim()
        .notEmpty()
        .withMessage("Plan name cannot be empty.")
        .isLength({ max: 100 })
        .withMessage("Plan name cannot exceed 100 characters."),

    body("description")
        .optional()
        .isString()
        .withMessage("Description must be text."),

    body("durationMonths")
        .optional()
        .isInt({ min: 0, max: 12 })
        .withMessage("Duration must be between 0 and 12 months."),

    body("trialDays")
        .optional()
        .isInt({ min: 0 })
        .withMessage("Trial days must be a non-negative number."),

    body("price")
        .optional()
        .isFloat({ min: 0 })
        .withMessage("Plan price must be zero or a positive number."),

    body("currency")
        .optional()
        .isString()
        .trim()
        .isLength({ min: 3, max: 3 })
        .withMessage("Currency must be a valid 3-letter code."),

    body("features")
        .optional()
        .isArray()
        .withMessage("Features must be an array."),

    body("maxUsers")
        .optional()
        .isInt({ min: 0 })
        .withMessage("Maximum users must be a non-negative number."),

    body("isTrialPlan")
        .optional()
        .isBoolean()
        .withMessage("Trial plan value must be true or false."),

    body("isActive")
        .optional()
        .isBoolean()
        .withMessage("Active status must be true or false.")
];

// ==========================================
// SUBSCRIPTION VALIDATORS
// ==========================================

export const createSubscriptionValidator = [
    body("restaurant")
        .notEmpty()
        .withMessage("Restaurant ID is required.")
        .isMongoId()
        .withMessage("Invalid restaurant ID."),

    body("plan")
        .notEmpty()
        .withMessage("Subscription plan ID is required.")
        .isMongoId()
        .withMessage("Invalid subscription plan ID."),

    body("startDate")
        .optional()
        .isISO8601()
        .withMessage("Invalid subscription start date."),

    body("endDate")
        .optional()
        .isISO8601()
        .withMessage("Invalid subscription end date."),

    body("status")
        .optional()
        .isIn([
            "Trial",
            "Active",
            "Expired",
            "Cancelled",
            "Suspended"
        ])
        .withMessage("Invalid subscription status."),

    body("paymentStatus")
        .optional()
        .isIn([
            "Pending",
            "Paid",
            "Failed",
            "Not Required",
            "Refunded"
        ])
        .withMessage("Invalid payment status."),

    body("amount")
        .optional()
        .isFloat({ min: 0 })
        .withMessage("Amount must be a non-negative number.")
];

export const updateSubscriptionStatusValidator = [
    param("id")
        .isMongoId()
        .withMessage("Invalid subscription ID."),

    body("status")
        .notEmpty()
        .withMessage("Subscription status is required.")
        .isIn([
            "Trial",
            "Active",
            "Expired",
            "Cancelled",
            "Suspended"
        ])
        .withMessage("Invalid subscription status.")
];

export const cancelSubscriptionValidator = [
    param("id")
        .isMongoId()
        .withMessage("Invalid subscription ID.")
];
