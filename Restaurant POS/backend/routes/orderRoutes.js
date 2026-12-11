
import express from "express";

import {
    createOrder,
    getOrders,
    getOrderById,
    updateOrder,
    cancelOrder,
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

// Create Order
router.post(
    "/",
    authorizeRoles("Employee"),
    createOrderValidator,
    createOrder
);

// Get All Orders
router.get(
    "/",
    authorizeRoles("Manager", "Employee"),
    getOrders
);

// Edit Order
router.patch(
    "/:id",
    authorizeRoles("Manager", "Employee"),
    updateOrder
);

// Update Order Status
router.patch(
    "/:id/status",
    authorizeRoles("Manager", "Employee"),
    updateOrderStatusValidator,
    updateOrderStatus
);

// Cancel Order
router.patch(
    "/:id/cancel",
    authorizeRoles("Manager", "Employee"),
    cancelOrder
);

// Get Single Order
router.get(
    "/:id",
    authorizeRoles("Manager", "Employee"),
    getOrderById
);

export default router;
