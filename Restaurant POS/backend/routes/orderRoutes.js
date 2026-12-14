
import express from "express";

import {
    createOrder,
    getOrders,
    getOrderById,
    updateOrder,
    cancelOrder,
    updateOrderStatus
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

// Employee creates orders.
router.post(
    "/",
    authorizeRoles("Employee"),
    createOrderValidator,
    createOrder
);

// Employee and Kitchen can view orders.
router.get(
    "/",
    authorizeRoles("Employee", "Kitchen"),
    getOrders
);

router.get(
    "/:id",
    authorizeRoles("Employee", "Kitchen"),
    getOrderById
);

// Only Employee can edit or cancel orders.
router.patch(
    "/:id",
    authorizeRoles("Employee"),
    updateOrderValidator,
    updateOrder
);

router.patch(
    "/:id/cancel",
    authorizeRoles("Employee"),
    cancelOrder
);

// Employee and Kitchen can update order status.
// Kitchen-specific status restrictions will be enforced in the controller.
router.patch(
    "/:id/status",
    authorizeRoles("Employee", "Kitchen"),
    updateOrderStatusValidator,
    updateOrderStatus
);

export default router;
