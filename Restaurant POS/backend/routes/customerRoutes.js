import express from "express";

import {
    getCustomers,
    getCustomerStats,
    getCustomerById,
    getCustomerOrderHistory,
    createCustomer,
    updateCustomer,
    deleteCustomer
} from "../controllers/customerController.js";

import protect from "../middleware/authMiddleware.js";
import authorizeRoles from "../middleware/roleMiddleware.js";

const router = express.Router();

router.use(protect);
router.use(authorizeRoles("Manager"));

// Customer statistics
router.get(
    "/stats",
    getCustomerStats
);

// Customer listing and search
router.get(
    "/",
    getCustomers
);

// Create customer
router.post(
    "/",
    createCustomer
);

// Customer order history
router.get(
    "/:id/orders",
    getCustomerOrderHistory
);

// Single customer details
router.get(
    "/:id",
    getCustomerById
);

// Update customer
router.patch(
    "/:id",
    updateCustomer
);

// Delete customer
router.delete(
    "/:id",
    deleteCustomer
);

export default router;