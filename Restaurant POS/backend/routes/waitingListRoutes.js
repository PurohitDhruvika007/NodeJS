
import express from "express";

import {
    addToWaitingList,
    getWaitingList,
    updateWaitingListStatus
} from "../controllers/waitingListController.js";

import protect from "../middleware/authMiddleware.js";
import authorizeRoles from "../middleware/roleMiddleware.js";

import { body, param } from "express-validator";
import validate from "../middleware/validateMiddleware.js";

const router = express.Router();

router.use(protect, authorizeRoles("Manager", "Employee"));

router.post(
    "/",
    [
        body("customerName")
            .trim()
            .notEmpty()
            .withMessage("Customer name is required."),

        body("customerPhone")
            .trim()
            .notEmpty()
            .withMessage("Customer phone is required."),

        body("customerCount")
            .isInt({ min: 1 })
            .withMessage("Customer count must be a positive whole number."),

        validate
    ],
    addToWaitingList
);

router.get("/", getWaitingList);

router.patch(
    "/:id/status",
    [
        param("id")
            .isMongoId()
            .withMessage("Invalid waiting-list ID."),

        body("status")
            .isIn(["Called", "Cancelled"])
            .withMessage("Status must be Called or Cancelled."),

        body("tableId")
            .optional()
            .isMongoId()
            .withMessage("Invalid table ID."),

        validate
    ],
    updateWaitingListStatus
);

export default router;
