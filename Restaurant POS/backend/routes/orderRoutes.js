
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
    createOrderValidator,
    updateOrderValidator,
    updateOrderStatusValidator
} from "../validators/orderValidator.js";

import protect from "../middleware/authMiddleware.js";
import authorizeRoles from "../middleware/roleMiddleware.js";

const router = express.Router();

router.use(protect);

// Employee and Kitchen can view orders.
// Manager access is retained for existing management workflows.
router.get(
    "/",
    authorizeRoles("Manager", "Employee", "Kitchen"),
    getOrders
);

router.get(
    "/:id",
    authorizeRoles("Manager", "Employee", "Kitchen"),
    getOrderById
);

// Kitchen can update only individual kitchen item status.
router.patch(
    "/:id/kitchen-items/:itemId/status",
    authorizeRoles("Kitchen"),
    updateKitchenItemStatus
);

// Employee order operations.
router.post(
    "/",
    authorizeRoles("Employee"),
    createOrderValidator,
    createOrder
);

router.patch(
    "/:id",
    authorizeRoles("Employee"),
    updateOrderValidator,
    updateOrder
);

router.patch(
    "/:id/status",
    authorizeRoles("Employee"),
    updateOrderStatusValidator,
    updateOrderStatus
);

router.patch(
    "/:id/cancel",
    authorizeRoles("Employee"),
    cancelOrder
);

export default router;
