
import express from "express";

import {
    createOrder,
    getOrders,
    getOrderById,
    updateOrderStatus
} from "../controllers/orderController.js";

import protect from "../middleware/authMiddleware.js";
import authorizeRoles from "../middleware/roleMiddleware.js";

import {
    createOrderValidator,
    updateOrderStatusValidator
} from "../validators/orderValidator.js";

const router = express.Router();

router.use(protect);

// Employee creates orders
router.post(
    "/",
    authorizeRoles("Employee"),
    createOrderValidator,
    createOrder
);

// Manager and Employee view orders
router.get(
    "/",
    authorizeRoles("Manager", "Employee"),
    getOrders
);

router.get(
    "/:id",
    authorizeRoles("Manager", "Employee"),
    getOrderById
);

// Manager and Employee update order status
router.patch(
    "/:id/status",
    authorizeRoles("Manager", "Employee"),
    updateOrderStatusValidator,
    updateOrderStatus
);

export default router;
