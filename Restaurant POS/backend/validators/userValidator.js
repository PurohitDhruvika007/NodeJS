
import { body } from "express-validator";
import validate from "../middleware/validateMiddleware.js";

const validRoles = ["Manager", "Employee", "Kitchen"];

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
        .matches(/^[0-9]{10}$/)
        .withMessage("Phone number must contain exactly 10 digits"),

    body("role")
        .notEmpty()
        .withMessage("Role is required")
        .isIn(validRoles)
        .withMessage("Role must be Manager, Employee or Kitchen"),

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
        .optional()
        .trim()
        .matches(/^[0-9]{10}$/)
        .withMessage("Phone number must contain exactly 10 digits"),

    body("role")
        .optional()
        .isIn(validRoles)
        .withMessage("Role must be Manager, Employee or Kitchen"),

    body("isActive")
        .optional()
        .isBoolean()
        .withMessage("Account status must be true or false")
        .toBoolean(),

    validate
];

export const updateUserStatusValidator = [
    body("isActive")
        .exists()
        .withMessage("Account status is required")
        .bail()
        .isBoolean()
        .withMessage("Account status must be true or false")
        .toBoolean(),

    validate
];
