
import { body } from "express-validator";

import validate from "../middleware/validateMiddleware.js";

export const superAdminLoginValidator = [
    body("email")
        .trim()
        .notEmpty()
        .withMessage("Email is required.")
        .isEmail()
        .withMessage("Please enter a valid email address.")
        .normalizeEmail(),

    body("password")
        .notEmpty()
        .withMessage("Password is required."),

    validate
];

export const changeSuperAdminPasswordValidator = [
    body("currentPassword")
        .notEmpty()
        .withMessage("Current password is required."),

    body("newPassword")
        .notEmpty()
        .withMessage("New password is required.")
        .isLength({ min: 8, max: 128 })
        .withMessage("New password must be between 8 and 128 characters."),

    validate
];
