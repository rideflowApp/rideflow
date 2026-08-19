import express from "express";
import {
  getDriverProfile,
  submitDriverProfileChanges,
  updateDriverLocation,
  toggleOnlineStatus,
  getAvailableTrips,
  getDriverStats,
  getAvailableDrivers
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

export default router;
