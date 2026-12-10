
import express from "express";

import {
    getSalesReport,
    getDishReport,
    getEmployeeReport,
    getGSTReport,
    getProfitReport,
    exportExcelReport,
    exportPDFReport
} from "../controllers/reportController.js";

import protect from "../middleware/authMiddleware.js";
import authorizeRoles from "../middleware/roleMiddleware.js";

const router = express.Router();

router.use(protect);
router.use(authorizeRoles("Manager"));

router.get("/sales", getSalesReport);
router.get("/dishes", getDishReport);
router.get("/employees", getEmployeeReport);
router.get("/gst", getGSTReport);
router.get("/profit", getProfitReport);

router.get("/export/excel", exportExcelReport);
router.get("/export/pdf", exportPDFReport);

export default router;
