
import express from "express";

import {
    createSupplier,
    getSuppliers,
    getSupplierById,
    updateSupplier,
    updateSupplierStatus
} from "../controllers/supplierController.js";

import protect from "../middleware/authMiddleware.js";
import authorizeRoles from "../middleware/roleMiddleware.js";

const router = express.Router();

router.use(protect);
router.use(authorizeRoles("Manager"));

router.get("/", getSuppliers);
router.post("/", createSupplier);

router.get("/:id", getSupplierById);
router.put("/:id", updateSupplier);
router.patch("/:id/status", updateSupplierStatus);

export default router;
