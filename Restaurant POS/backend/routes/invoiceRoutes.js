
import express from "express";

import {
    createInvoice,
    getInvoices,
    getInvoiceById,
    downloadInvoicePDF
} from "../controllers/invoiceController.js";

import protect from "../middleware/authMiddleware.js";
import authorizeRoles from "../middleware/roleMiddleware.js";

const router = express.Router();

router.use(protect, authorizeRoles("Manager", "Employee"));

router.post("/", createInvoice);
router.get("/", getInvoices);
router.get("/:id/pdf", downloadInvoicePDF);
router.get("/:id", getInvoiceById);

export default router;
