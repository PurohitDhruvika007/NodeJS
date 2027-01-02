
import express from "express";

import {
    createPublicOrder
} from "../controllers/publicOrderController.js";

import {
    createPublicOrderValidator
} from "../validators/publicOrderValidator.js";

import publicRestaurant from "../middleware/publicRestaurantMiddleware.js";

const router = express.Router();

router.use(publicRestaurant);

router.post(
    "/",
    createPublicOrderValidator,
    createPublicOrder
);

export default router;
