
import { body } from "express-validator";
import validate from "../middleware/validateMiddleware.js";

export const createUserValidator = [
    body("name")
        .trim()
        .notEmpty()
        .withMessage("Name is required")
        .isLength({ min: 2, max: 50 })
        .withMessage("Name must be between 2 and 50 characters"),

    body("email")
        .trim()
        .notEmpty()
        .withMessage("Email is required")
        .isEmail()
        .withMessage("Enter a valid email")
        .normalizeEmail(),

    body("password")
        .notEmpty()
        .withMessage("Password is required")
        .isLength({ min: 8 })
        .withMessage("Password must be at least 8 characters"),

    body("phone")
        .trim()
        .notEmpty()
        .withMessage("Phone number is required")
        .matches(/^[0-9+\-\s()]{7,20}$/)
        .withMessage("Enter a valid phone number"),

    body("role")
        .notEmpty()
        .withMessage("Role is required")
        .isIn(["Manager", "Employee"])
        .withMessage("Role must be Manager or Employee"),

    validate
];

export const updateUserValidator = [
    body("name")
        .optional()
        .trim()
        .notEmpty()
        .withMessage("Name cannot be empty")
        .isLength({ min: 2, max: 50 })
        .withMessage("Name must be between 2 and 50 characters"),

    body("email")
        .optional()
        .trim()
        .notEmpty()
        .withMessage("Email cannot be empty")
        .isEmail()
        .withMessage("Enter a valid email")
        .normalizeEmail(),

    body("phone")
        .trim()
        .notEmpty()
        .withMessage("Phone number is required")
        .matches(/^[0-9+\-\s()]{7,20}$/)
        .withMessage("Enter a valid phone number")
        .custom((value) => {
            const digits = value.replace(/\D/g, "");

            return digits.length >= 7 && digits.length <= 15;
        })
        .withMessage("Phone number must contain 7 to 15 digits"),

    validate
];
