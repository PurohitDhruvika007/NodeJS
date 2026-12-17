
import express from "express";

import {
    createOrder,
    getOrders,
    getOrderById,
    updateOrder,
    cancelOrder,
    updateOrderStatus,
    updateKitchenItemStatus
} from "../controllers/orderController.js";

import {
    getPublicOrderQueue,
    acceptPublicOrder
} from "../controllers/publicOrderController.js";

import {
    createOrderValidator,
    updateOrderValidator,
    updateOrderStatusValidator
} from "../validators/orderValidator.js";

import protect from "../middleware/authMiddleware.js";
import authorizeRoles from "../middleware/roleMiddleware.js";

const router = express.Router();

router.use(protect);

// Employee public order queue.
router.get(
    "/public-queue",
    authorizeRoles("Employee"),
    getPublicOrderQueue
);

// Employee accepts a public order.
router.patch(
    "/public/:id/accept",
    authorizeRoles("Employee"),
    acceptPublicOrder
);

// Existing order listing.
router.get(
    "/",
    authorizeRoles("Manager", "Employee", "Kitchen"),
    getOrders
);

// Existing kitchen item status update.
router.patch(
    "/:id/kitchen-items/:itemId/status",
    authorizeRoles("Kitchen"),
    updateKitchenItemStatus
);

// Existing order creation.
router.post(
    "/",
    authorizeRoles("Employee"),
    createOrderValidator,
    createOrder
);

// Existing order update.
router.patch(
    "/:id",
    authorizeRoles("Employee"),
    updateOrderValidator,
    updateOrder
);

// Existing order status update.
router.patch(
    "/:id/status",
    authorizeRoles("Employee"),
    updateOrderStatusValidator,
    updateOrderStatus
);

// Existing order cancellation.
router.patch(
    "/:id/cancel",
    authorizeRoles("Employee"),
    cancelOrder
);

// Existing single order details.
router.get(
    "/:id",
    authorizeRoles("Manager", "Employee", "Kitchen"),
    getOrderById
);

export default router;
