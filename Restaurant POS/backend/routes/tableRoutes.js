
import express from "express";

import {
    createTable,
    getTables,
    getTableById,
    updateTable,
    updateTableStatus,
    deleteTable
} from "../controllers/tableController.js";

import protect from "../middleware/authMiddleware.js";
import authorizeRoles from "../middleware/roleMiddleware.js";

import {
    createTableValidator,
    updateTableValidator,
    updateTableStatusValidator
} from "../validators/tableValidator.js";

const router = express.Router();

router.use(protect);

// Manager and Employee can view tables
router.get(
    "/",
    authorizeRoles("Manager", "Employee"),
    getTables
);

router.get(
    "/:id",
    authorizeRoles("Manager", "Employee"),
    getTableById
);

// Only Manager can create, edit and delete tables
router.post(
    "/",
    authorizeRoles("Manager"),
    createTableValidator,
    createTable
);

router.put(
    "/:id",
    authorizeRoles("Manager"),
    updateTableValidator,
    updateTable
);

router.delete(
    "/:id",
    authorizeRoles("Manager"),
    deleteTable
);

// Both roles can perform table operations.
// Controller will enforce which statuses each role can set.
router.patch(
    "/:id/status",
    authorizeRoles("Manager", "Employee"),
    updateTableStatusValidator,
    updateTableStatus
);

export default router;
