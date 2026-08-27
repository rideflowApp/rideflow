import express from "express";
import {
  getDriverProfile,
  submitDriverProfileChanges,
  updateDriverLocation,
  toggleOnlineStatus,
  getAvailableTrips,
  getDriverStats,
  getAvailableDrivers,
  getDriverWallet,
  requestWithdrawal
} from "../controllers/driverController.js";
import { protect, authorize } from "../middleware/auth.js";

const router = express.Router();

router.get("/profile", protect, getDriverProfile);
router.patch("/profile", protect, authorize("driver"), submitDriverProfileChanges);
router.patch("/location", protect, updateDriverLocation);
router.patch("/online-status", protect, toggleOnlineStatus);
router.get("/available-trips", protect, getAvailableTrips);
router.get("/available", protect, getAvailableDrivers);
router.get("/stats", protect, getDriverStats);
router.get("/wallet", protect, authorize("driver"), getDriverWallet);
router.post("/wallet/withdrawals", protect, authorize("driver"), requestWithdrawal);

export default router;
