
import express from "express";

import {
    getInventoryItems,
    getInventoryItemById,
    createInventoryItem,
    updateInventoryItem,
    deleteInventoryItem,
    manageStock,
    getStockHistory,
    getInventoryCategories
} from "../controllers/inventoryController.js";

import protect from "../middleware/authMiddleware.js";
import authorizeRoles from "../middleware/roleMiddleware.js";

const router = express.Router();

router.use(protect);
router.use(authorizeRoles("Manager"));

// Inventory items
router.get("/", getInventoryItems);
router.post("/", createInventoryItem);

// Inventory categories
router.get("/categories", getInventoryCategories);

// Stock history
router.get("/history", getStockHistory);

// Individual inventory item
router.get("/:id", getInventoryItemById);
router.patch("/:id", updateInventoryItem);
router.delete("/:id", deleteInventoryItem);

// Stock operations
router.post("/:id/stock", manageStock);

export default router;
