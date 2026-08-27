import express from "express";
import {
  createTrip,
  estimateTripFare,
  getTrip,
  getUserTrips,
  acceptTrip,
  updateTripStatus,
  cancelTrip,
  confirmTripCompletion
} from "../controllers/tripController.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();

router.post("/", protect, createTrip);
router.post("/estimate", protect, estimateTripFare);
router.get("/", protect, getUserTrips);
router.get("/:id", protect, getTrip);
router.patch("/:id/accept", protect, acceptTrip);
router.patch("/:id/status", protect, updateTripStatus);
router.patch("/:id/confirm-completion", protect, confirmTripCompletion);
router.patch("/:id/cancel", protect, cancelTrip);

export default router;
