
import { body } from "express-validator";
import validate from "../middleware/validateMiddleware.js";

export const createTableValidator = [
    body("tableNumber")
        .notEmpty()
        .withMessage("Table number is required"),

    body("capacity")
        .notEmpty()
        .withMessage("Table capacity is required")
        .toInt()
        .isInt({ min: 1 })
        .withMessage("Capacity must be at least 1"),

    body("name")
        .optional()
        .trim()
        .isLength({ max: 50 })
        .withMessage("Table name cannot exceed 50 characters"),

    body("section")
        .optional()
        .trim()
        .isLength({ max: 50 })
        .withMessage("Section cannot exceed 50 characters"),

    validate
];

export const updateTableValidator = [
    body("tableNumber")
        .optional()
        .notEmpty()
        .withMessage("Table number cannot be empty"),

    body("capacity")
        .optional()
        .toInt()
        .isInt({ min: 1 })
        .withMessage("Capacity must be at least 1"),

    body("name")
        .optional()
        .trim()
        .isLength({ max: 50 })
        .withMessage("Table name cannot exceed 50 characters"),

    body("section")
        .optional()
        .trim()
        .isLength({ max: 50 })
        .withMessage("Section cannot exceed 50 characters"),

    validate
];

export const updateTableStatusValidator = [
    body("status")
        .notEmpty()
        .withMessage("Table status is required")
        .isIn(["Available", "Reserved", "Occupied", "Cleaning"])
        .withMessage("Invalid table status"),

    validate
];
