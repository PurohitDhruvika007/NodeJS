
import { body } from "express-validator";
import mongoose from "mongoose";
import validate from "../middleware/validateMiddleware.js";

export const createInvoiceValidator = [
    body("orderId")
        .notEmpty()
        .withMessage("Order ID is required")
        .custom((value) => mongoose.Types.ObjectId.isValid(value))
        .withMessage("Invalid order ID"),

    validate
];
