
import express from "express";
import {
    createOrder,
    getOrders,
    getOrderById,
    updateOrderStatus
} from "../controllers/orderController.js";

import protect from "../middleware/authMiddleware.js";
import authorizeRoles from "../middleware/roleMiddleware.js";

const router = express.Router();

router.use(protect);

router.post("/", authorizeRoles("Employee"), createOrder);

router.get("/", authorizeRoles("Manager", "Employee"), getOrders);

router.get("/:id", authorizeRoles("Manager", "Employee"), getOrderById);

router.patch("/:id/status", authorizeRoles("Manager", "Employee"), updateOrderStatus);

export default router;
