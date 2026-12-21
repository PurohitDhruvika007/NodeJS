
import express from "express";

import {
    createUser,
    getAllUsers,
    getUserById,
    updateUser,
    updateUserStatus,
    deleteUser
} from "../controllers/userController.js";

import {
    createUserValidator,
    updateUserValidator,
    updateUserStatusValidator
} from "../validators/userValidator.js";

import protect from "../middleware/authMiddleware.js";
import authorizeRoles from "../middleware/roleMiddleware.js";

const router = express.Router();

router.use(protect, authorizeRoles("Manager"));

router.post("/", createUserValidator, createUser);

router.get("/", getAllUsers);

router.get("/:id", getUserById);

router.put("/:id", updateUserValidator, updateUser);

router.patch(
    "/:id/status",
    updateUserStatusValidator,
    updateUserStatus
);

router.delete("/:id", deleteUser);

export default router;
