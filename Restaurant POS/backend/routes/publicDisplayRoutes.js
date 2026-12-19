
import express from "express";
import {
    getPublicDisplayOrders
} from "../controllers/publicDisplayController.js";

const router = express.Router();

router.get("/customer-display/orders", getPublicDisplayOrders);

export default router;
