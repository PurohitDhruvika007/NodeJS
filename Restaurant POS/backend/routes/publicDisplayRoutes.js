
import express from "express";

import {
    getPublicDisplayOrders
} from "../controllers/publicDisplayController.js";

import publicRestaurant from "../middleware/publicRestaurantMiddleware.js";

const router = express.Router();

router.get(
    "/customer-display/orders",
    publicRestaurant,
    getPublicDisplayOrders
);

export default router;
