import User from "../models/User.js";
import Driver from "../models/Driver.js";
import Trip from "../models/Trip.js";
import Withdrawal from "../models/Withdrawal.js";

export const getDashboardStats = async (req, res, next) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalDrivers = await Driver.countDocuments();
    const totalTrips = await Trip.countDocuments();
    const activeTrips = await Trip.countDocuments({ status: { $in: ["accepted", "in_transit"] } });

    const completedTrips = await Trip.find({ status: "completed" });
    const totalRevenue = completedTrips.reduce((sum, trip) => sum + trip.fareAmount, 0);

    res.json({
      stats: {
        totalUsers,
        totalDrivers,
        totalTrips,
        activeTrips,
        totalRevenue,
        averageRating: 4.8
      }
    });
  } catch (error) {
    next(error);
  }
};

export const getAllUsers = async (req, res, next) => {
  try {
    const users = await User.find().select("-password").limit(100);
    res.json({ users });
  } catch (error) {
    next(error);
  }
};

export const getAllDrivers = async (req, res, next) => {
  try {
    const drivers = await Driver.find()
      .populate("userId", "fullName email phone profilePicture city language averageRating")
      .limit(100);

    res.json({ drivers });
  } catch (error) {
    next(error);
  }
};

export const approveDriverChanges = async (req, res, next) => {
  try {
    const driver = await Driver.findById(req.params.driverId);

    if (!driver) {
      return res.status(404).json({ message: "Driver not found" });
    }

    if (driver.profileChangeStatus !== "pending" || !driver.pendingProfile) {
      return res.status(400).json({ message: "No pending changes to approve" });
    }

    const pending = driver.pendingProfile;
    const user = await User.findById(driver.userId);
    if (!user) {
      return res.status(404).json({ message: "Driver user not found" });
    }

    Object.assign(user, {
      fullName: pending.user?.fullName,
      phone: pending.user?.phone,
      profilePicture: pending.user?.profilePicture
    });
    Object.assign(driver, {
      licenseNumber: pending.licenseNumber,
      licenseExpiry: pending.licenseExpiry,
      vehicle: pending.vehicle,
      pricing: pending.pricing,
      documents: pending.documents,
      pendingProfile: null,
      profileChangeStatus: "none",
      profileChangeReviewedAt: new Date()
    });

    await user.save();
    await driver.save();
    res.json({ message: "Driver changes approved", driver });
  } catch (error) {
    next(error);
  }
};

export const rejectDriverChanges = async (req, res, next) => {
  try {
    const driver = await Driver.findByIdAndUpdate(
      req.params.driverId,
      { pendingProfile: null, profileChangeStatus: "rejected", profileChangeReviewedAt: new Date() },
      { new: true }
    );

    if (!driver) {
      return res.status(404).json({ message: "Driver not found" });
    }

    res.json({ message: "Driver changes rejected", driver });
  } catch (error) {
    next(error);
  }
};

export const getAllTrips = async (req, res, next) => {
  try {
    const trips = await Trip.find()
      .populate("passengerId", "fullName phone")
      .populate("driverId", "fullName phone")
      .sort({ createdAt: -1 })
      .limit(100);

    res.json({ trips });
  } catch (error) {
    next(error);
  }
};

export const getWithdrawals = async (req, res, next) => {
  try {
    const withdrawals = await Withdrawal.find()
      .populate("driverId", "fullName email phone")
      .sort({ createdAt: -1 })
      .limit(100);
    res.json({ withdrawals });
  } catch (error) {
    next(error);
  }
};

export const reviewWithdrawal = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!["approved", "rejected"].includes(status)) {
      return res.status(400).json({ message: "Choose approved or rejected" });
    }

    const withdrawal = await Withdrawal.findOneAndUpdate(
      { _id: req.params.withdrawalId, status: "pending" },
      { status, reviewedBy: req.userId, reviewedAt: new Date() },
      { new: true }
    ).populate("driverId", "fullName email phone");
    if (!withdrawal) {
      return res.status(404).json({ message: "Pending withdrawal not found" });
    }
    res.json({ message: `Withdrawal ${status}`, withdrawal });
  } catch (error) {
    next(error);
  }
};

export const deactivateUser = async (req, res, next) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.params.userId,
      { isActive: false },
      { new: true }
    );

    res.json({ message: "User deactivated", user });
  } catch (error) {
    next(error);
  }
};

export const activateUser = async (req, res, next) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.params.userId,
      { isActive: true },
      { new: true }
    );

    res.json({ message: "User activated", user });
  } catch (error) {
    next(error);
  }
};

export const changeUserPassword = async (req, res, next) => {
  try {
    const { password } = req.body;

    if (!password || password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters" });
    }

    const user = await User.findById(req.params.userId).select("+password");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    user.password = password;
    await user.save();
    res.json({ message: "Password changed successfully" });
  } catch (error) {
    next(error);
  }
};

export const deleteUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.userId);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    await User.findByIdAndDelete(req.params.userId);
    res.json({ message: "User deleted" });
  } catch (error) {
    next(error);
  }
};

export const verifyDriver = async (req, res, next) => {
  try {
    const driver = await Driver.findByIdAndUpdate(
      req.params.driverId,
      { isVerified: true },
      { new: true }
    );

    res.json({ message: "Driver verified", driver });
  } catch (error) {
    next(error);
  }
};
