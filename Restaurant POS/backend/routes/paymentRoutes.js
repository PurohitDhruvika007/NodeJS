
import express from "express";

import {
    createPayment
} from "../controllers/paymentController.js";

import protect from "../middleware/authMiddleware.js";
import authorizeRoles from "../middleware/roleMiddleware.js";

const router = express.Router();

router.use(protect, authorizeRoles("Manager", "Employee"));

router.post("/", createPayment);

export default router;
