
import { body } from "express-validator";
import validate from "../middleware/validateMiddleware.js";

export const createDishValidator = [
    body("name")
        .trim()
        .notEmpty()
        .withMessage("Dish name is required")
        .isLength({ min: 2, max: 100 })
        .withMessage("Dish name must be between 2 and 100 characters"),

    body("category")
        .notEmpty()
        .withMessage("Category is required")
        .isMongoId()
        .withMessage("Invalid category ID"),

    body("description")
        .optional()
        .trim()
        .isLength({ max: 500 })
        .withMessage("Description cannot exceed 500 characters"),

    body("price")
        .notEmpty()
        .withMessage("Price is required")
        .isFloat({ min: 0.01 })
        .withMessage("Price must be greater than zero"),

    body("gstRate")
        .notEmpty()
        .withMessage("GST rate is required")
        .isFloat({ min: 0, max: 100 })
        .withMessage("GST rate must be between 0 and 100"),

    body("costPrice")
        .optional()
        .isFloat({ min: 0 })
        .withMessage("Cost price cannot be negative"),

    body("isAvailable")
        .optional()
        .isBoolean()
        .withMessage("Availability must be true or false"),

    validate
];

export const updateDishValidator = [
    body("name")
        .optional()
        .trim()
        .notEmpty()
        .withMessage("Dish name cannot be empty")
        .isLength({ min: 2, max: 100 })
        .withMessage("Dish name must be between 2 and 100 characters"),

    body("category")
        .optional()
        .isMongoId()
        .withMessage("Invalid category ID"),

    body("description")
        .optional()
        .trim()
        .isLength({ max: 500 })
        .withMessage("Description cannot exceed 500 characters"),

    body("price")
        .optional()
        .isFloat({ min: 0.01 })
        .withMessage("Price must be greater than zero"),

    body("gstRate")
        .optional()
        .isFloat({ min: 0, max: 100 })
        .withMessage("GST rate must be between 0 and 100"),

    body("costPrice")
        .optional()
        .isFloat({ min: 0 })
        .withMessage("Cost price cannot be negative"),

    body("isAvailable")
        .optional()
        .isBoolean()
        .withMessage("Availability must be true or false"),

    validate
];
