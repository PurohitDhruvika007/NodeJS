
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
    body("orderType")
        .optional()
        .isIn(["Dine-in", "Takeaway"])
        .withMessage("Order type must be Dine-in or Takeaway."),

    body("tableId")
        .if((value, { req }) => {
            return !req.body.orderType ||
                req.body.orderType === "Dine-in";
        })
        .notEmpty()
        .withMessage("Table ID is required for dine-in orders.")
        .isMongoId()
        .withMessage("Invalid table ID."),

    body("tableId")
        .if(body("orderType").equals("Takeaway"))
        .optional({ values: "falsy" })
        .isMongoId()
        .withMessage("Invalid table ID."),

    ...orderItemsValidator,

    body("customerName")
        .optional()
        .trim(),

    body("customerPhone")
        .optional()
        .trim()
        .matches(/^\d{10}$/)
        .withMessage("Customer phone must contain exactly 10 digits."),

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
