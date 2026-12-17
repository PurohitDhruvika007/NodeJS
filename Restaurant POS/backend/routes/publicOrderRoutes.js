
import express from "express";

import {
    createPublicOrder
} from "../controllers/publicOrderController.js";

import createPublicOrderValidator from "../validators/publicOrderValidator.js";

const router = express.Router();

router.post(
    "/",
    createPublicOrderValidator,
    createPublicOrder
);

export default router;
