import express from "express";
import {
  getDashboardStats,
  getAllUsers,
  getAllDrivers,
  getAllTrips,
  deactivateUser,
  activateUser,
  changeUserPassword,
  deleteUser,
  verifyDriver,
  approveDriverChanges,
  rejectDriverChanges,
  getWithdrawals,
  reviewWithdrawal
} from "../controllers/adminController.js";
import { protect, authorize } from "../middleware/auth.js";

const router = express.Router();

router.get("/stats", protect, authorize("admin"), getDashboardStats);
router.get("/users", protect, authorize("admin"), getAllUsers);
router.get("/drivers", protect, authorize("admin"), getAllDrivers);
router.get("/trips", protect, authorize("admin"), getAllTrips);
router.get("/withdrawals", protect, authorize("admin"), getWithdrawals);
router.patch("/withdrawals/:withdrawalId", protect, authorize("admin"), reviewWithdrawal);
router.patch("/users/:userId/deactivate", protect, authorize("admin"), deactivateUser);
router.patch("/users/:userId/activate", protect, authorize("admin"), activateUser);
router.patch("/users/:userId/password", protect, authorize("admin"), changeUserPassword);
router.delete("/users/:userId", protect, authorize("admin"), deleteUser);
router.patch("/drivers/:driverId/verify", protect, authorize("admin"), verifyDriver);
router.patch("/drivers/:driverId/approve-changes", protect, authorize("admin"), approveDriverChanges);
router.patch("/drivers/:driverId/reject-changes", protect, authorize("admin"), rejectDriverChanges);

export default router;
