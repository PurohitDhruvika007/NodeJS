
import express from "express";

import {
    getSmsCustomers
} from "../controllers/smsController.js";

import {
    updateSmsConsent
} from "../controllers/smsConsentController.js";

import {
    sendSmsCampaign
} from "../controllers/smsSendController.js";

import {
    getSmsCampaignHistory
} from "../controllers/smsHistoryController.js";

import protect from "../middleware/authMiddleware.js";
import authorizeRoles from "../middleware/roleMiddleware.js";

const router = express.Router();

router.use(protect);
router.use(authorizeRoles("Manager"));

router.get("/customers", getSmsCustomers);

router.patch("/consent", updateSmsConsent);

router.post("/send", sendSmsCampaign);

router.get("/history", getSmsCampaignHistory);

export default router;
