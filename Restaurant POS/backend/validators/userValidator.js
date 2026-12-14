
import { body } from "express-validator";
import validate from "../middleware/validateMiddleware.js";

const allowedRoles = ["MANAGER", "EMPLOYEE", "KITCHEN"];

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
        .optional({ checkFalsy: true })
        .trim()
        .matches(/^[0-9]{10}$/)
        .withMessage("Phone number must contain exactly 10 digits"),

    body("role")
        .trim()
        .customSanitizer((value) => value.toUpperCase())
        .isIn(allowedRoles)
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
        .optional({ checkFalsy: true })
        .trim()
        .matches(/^[0-9]{10}$/)
        .withMessage("Phone number must contain exactly 10 digits"),

    body("role")
        .optional()
        .trim()
        .customSanitizer((value) => value.toUpperCase())
        .isIn(allowedRoles)
        .withMessage("Role must be Manager, Employee or Kitchen"),

    validate
];
