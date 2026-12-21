
import express from "express";

import protectSuperAdmin from "../middleware/superAdminAuthMiddleware.js";

import {
    getAllRestaurants,
    getRestaurantById,
    createRestaurant,
    updateRestaurant,
    activateRestaurant,
    suspendRestaurant,
    deleteRestaurant
} from "../controllers/superAdminRestaurantController.js";

import {
    createRestaurantValidator,
    updateRestaurantValidator
} from "../validators/restaurantValidator.js";

const router = express.Router();

router.use(protectSuperAdmin);

router
    .route("/")
    .get(getAllRestaurants)
    .post(createRestaurantValidator, createRestaurant);

router
    .route("/:id")
    .get(getRestaurantById)
    .put(updateRestaurantValidator, updateRestaurant)
    .delete(deleteRestaurant);

router.patch("/:id/activate", activateRestaurant);

router.patch("/:id/suspend", suspendRestaurant);

export default router;
