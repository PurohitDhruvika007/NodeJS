
import express from "express";

import {
    getPublicMenu,
    getPublicTables
} from "../controllers/publicMenuController.js";

import {
    createPublicOrder
} from "../controllers/publicOrderController.js";

import {
    createPublicOrderValidator
} from "../validators/publicOrderValidator.js";

import publicRestaurant from "../middleware/publicRestaurantMiddleware.js";

const router = express.Router();

router.use(publicRestaurant);

router.get("/", getPublicMenu);

router.get("/tables", getPublicTables);

router.post(
    "/orders",
    createPublicOrderValidator,
    createPublicOrder
);

export default router;
