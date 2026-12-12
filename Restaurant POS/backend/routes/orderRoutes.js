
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

router.use(protect, authorizeRoles("Employee"));

router.post("/", createOrderValidator, createOrder);

router.get("/", getOrders);

router.get("/:id", getOrderById);

router.patch("/:id", updateOrderValidator, updateOrder);

router.patch(
    "/:id/status",
    updateOrderStatusValidator,
    updateOrderStatus
);

router.patch("/:id/cancel", cancelOrder);

export default router;
