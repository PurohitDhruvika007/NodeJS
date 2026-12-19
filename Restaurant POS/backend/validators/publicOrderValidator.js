
import { body } from "express-validator";
import mongoose from "mongoose";
import validate from "../middleware/validateMiddleware.js";

export const createPublicOrderValidator = [
    body("orderType")
        .trim()
        .notEmpty()
        .withMessage("Order type is required.")
        .isIn(["Dine-in", "Takeaway", "Online"])
        .withMessage("Order type must be Dine-in, Takeaway or Online."),

    body("orderSource")
        .optional()
        .trim()
        .isIn(["Direct", "Zomato", "Swiggy"])
        .withMessage("Invalid order source."),

    body("customerName")
        .trim()
        .notEmpty()
        .withMessage("Customer name is required.")
        .isLength({ min: 2, max: 100 })
        .withMessage("Customer name must be between 2 and 100 characters."),

    body("customerPhone")
        .trim()
        .matches(/^[0-9]{10}$/)
        .withMessage("Enter a valid 10-digit mobile number."),

    body("customerCount")
        .if(body("orderType").equals("Dine-in"))
        .notEmpty()
        .withMessage("Customer count is required for dine-in orders.")
        .isInt({ min: 1 })
        .withMessage("Customer count must be at least 1.")
        .toInt(),

    body("tableId")
        .if(body("orderType").equals("Dine-in"))
        .notEmpty()
        .withMessage("Please select a table for dine-in.")
        .custom((value) => mongoose.Types.ObjectId.isValid(value))
        .withMessage("Invalid table selection."),

    body("deliveryAddress")
        .if(body("orderType").equals("Online"))
        .trim()
        .notEmpty()
        .withMessage("Delivery address is required.")
        .isLength({ min: 5, max: 500 })
        .withMessage("Delivery address must be between 5 and 500 characters."),

    body("deliveryInstructions")
        .optional()
        .trim()
        .isLength({ max: 500 })
        .withMessage("Delivery instructions cannot exceed 500 characters."),

    body("paymentMethod")
        .optional()
        .trim()
        .isIn(["", "Cash", "Online", "UPI", "Card"])
        .withMessage("Invalid payment method."),

    body("items")
        .isArray({ min: 1 })
        .withMessage("Please add at least one dish to your order."),

    body("items.*")
        .custom((item) => {
            const dishId = item?.dish || item?.dishId;

            return mongoose.Types.ObjectId.isValid(dishId);
        })
        .withMessage("Invalid dish selection."),

    body("items.*.quantity")
        .isInt({ min: 1, max: 100 })
        .withMessage("Dish quantity must be between 1 and 100.")
        .toInt(),

    validate
];

export default createPublicOrderValidator;
