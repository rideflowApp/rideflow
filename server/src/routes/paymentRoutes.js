import express from "express";
import { initializePayment, skipPayment, verifyPayment } from "../controllers/paymentController.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();

router.post("/initialize", protect, initializePayment);
router.post("/verify", protect, verifyPayment);
router.post("/skip", protect, skipPayment);

export default router;