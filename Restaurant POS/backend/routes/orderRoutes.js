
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

// Order listing.
router.get(
    "/",
    authorizeRoles("Manager", "Employee", "Kitchen"),
    getOrders
);

// Kitchen updates individual item status.
router.patch(
    "/:id/kitchen-items/:itemId/status",
    authorizeRoles("Kitchen"),
    updateKitchenItemStatus
);

// Manager and Employee create orders.
router.post(
    "/",
    authorizeRoles("Manager", "Employee"),
    createOrderValidator,
    createOrder
);

// Manager and Employee update orders.
router.patch(
    "/:id",
    authorizeRoles("Manager", "Employee"),
    updateOrderValidator,
    updateOrder
);

// Manager and Employee update order status.
router.patch(
    "/:id/status",
    authorizeRoles("Manager", "Employee"),
    updateOrderStatusValidator,
    updateOrderStatus
);

// Manager and Employee cancel orders.
router.patch(
    "/:id/cancel",
    authorizeRoles("Manager", "Employee"),
    cancelOrder
);

// Single order details.
router.get(
    "/:id",
    authorizeRoles("Manager", "Employee", "Kitchen"),
    getOrderById
);

export default router;
