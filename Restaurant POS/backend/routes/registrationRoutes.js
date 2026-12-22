
import express from "express";
import registerRestaurant from "../controllers/registrationController.js";

const router = express.Router();

router.post("/", registerRestaurant);

export default router;
