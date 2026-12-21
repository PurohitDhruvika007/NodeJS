
import { body } from "express-validator";

import validate from "../middleware/validateMiddleware.js";

const restaurantFields = [
    body("restaurantName")
        .trim()
        .notEmpty()
        .withMessage("Restaurant name is required.")
        .isLength({ min: 2, max: 100 })
        .withMessage("Restaurant name must be between 2 and 100 characters."),

    body("ownerName")
        .trim()
        .notEmpty()
        .withMessage("Owner name is required.")
        .isLength({ min: 2, max: 100 })
        .withMessage("Owner name must be between 2 and 100 characters."),

    body("email")
        .trim()
        .notEmpty()
        .withMessage("Email is required.")
        .isEmail()
        .withMessage("Please enter a valid email address.")
        .normalizeEmail(),

    body("phone")
        .trim()
        .notEmpty()
        .withMessage("Phone number is required.")
        .matches(/^[0-9]{10}$/)
        .withMessage("Phone number must contain exactly 10 digits."),

    body("address")
        .optional()
        .isString()
        .withMessage("Address must be text.")
        .trim(),

    body("city")
        .optional()
        .isString()
        .withMessage("City must be text.")
        .trim(),

    body("state")
        .optional()
        .isString()
        .withMessage("State must be text.")
        .trim(),

    body("country")
        .optional()
        .isString()
        .withMessage("Country must be text.")
        .trim(),

    body("pincode")
        .optional()
        .isString()
        .withMessage("Pincode must be text.")
        .trim(),

    body("logo")
        .optional()
        .isString()
        .withMessage("Logo must be a valid string.")
        .trim()
];

export const createRestaurantValidator = [
    ...restaurantFields,
    validate
];

export const updateRestaurantValidator = [
    body("restaurantName")
        .optional()
        .trim()
        .isLength({ min: 2, max: 100 })
        .withMessage("Restaurant name must be between 2 and 100 characters."),

    body("ownerName")
        .optional()
        .trim()
        .isLength({ min: 2, max: 100 })
        .withMessage("Owner name must be between 2 and 100 characters."),

    body("email")
        .optional()
        .trim()
        .isEmail()
        .withMessage("Please enter a valid email address.")
        .normalizeEmail(),

    body("phone")
        .optional()
        .trim()
        .matches(/^[0-9]{10}$/)
        .withMessage("Phone number must contain exactly 10 digits."),

    body("address")
        .optional()
        .isString()
        .withMessage("Address must be text.")
        .trim(),

    body("city")
        .optional()
        .isString()
        .withMessage("City must be text.")
        .trim(),

    body("state")
        .optional()
        .isString()
        .withMessage("State must be text.")
        .trim(),

    body("country")
        .optional()
        .isString()
        .withMessage("Country must be text.")
        .trim(),

    body("pincode")
        .optional()
        .isString()
        .withMessage("Pincode must be text.")
        .trim(),

    body("logo")
        .optional()
        .isString()
        .withMessage("Logo must be a valid string.")
        .trim(),

    validate
];
