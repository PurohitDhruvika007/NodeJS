
import { body } from "express-validator";
import validate from "../middleware/validateMiddleware.js";

const orderItemsValidator = [
    body("items")
        .isArray({ min: 1 })
        .withMessage("An order must contain at least one item."),

    body("items.*.dishId")
        .notEmpty()
        .withMessage("Dish ID is required.")
        .isMongoId()
        .withMessage("Invalid dish ID."),

    body("items.*.quantity")
        .notEmpty()
        .withMessage("Quantity is required.")
        .toInt()
        .isInt({ min: 1, max: 100 })
        .withMessage("Quantity must be between 1 and 100.")
];

export const createOrderValidator = [
    body("tableId")
        .notEmpty()
        .withMessage("Table ID is required.")
        .isMongoId()
        .withMessage("Invalid table ID."),

    ...orderItemsValidator,

    body("customerName")
        .optional()
        .trim(),

    body("customerPhone")
        .optional()
        .trim(),

    body("customerCount")
        .optional()
        .isInt({ min: 1 })
        .withMessage("Customer count must be at least 1."),

    validate
];

export const updateOrderValidator = [
    ...orderItemsValidator,
    validate
];

export const updateOrderStatusValidator = [
    body("status")
        .notEmpty()
        .withMessage("Order status is required.")
        .isIn([
            "Pending",
            "Preparing",
            "Ready",
            "Completed",
            "Cancelled"
        ])
        .withMessage("Invalid order status."),

    validate
];
