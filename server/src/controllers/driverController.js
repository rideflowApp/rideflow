import Driver from "../models/Driver.js";
import User from "../models/User.js";
import Trip from "../models/Trip.js";
import { storeImage, storeImages } from "../utils/fileStorage.js";
import Withdrawal from "../models/Withdrawal.js";
import { normalizePhone } from "../utils/phone.js";

export const getDriverProfile = async (req, res, next) => {
  try {
    const driver = await Driver.findOne({ userId: req.userId }).populate(
      "userId",
      "fullName email phone profilePicture averageRating"
    );

    if (!driver) {
      return res.status(404).json({ message: "Driver profile not found" });
    }

    res.json({ driver });
  } catch (error) {
    next(error);
  }
};

export const submitDriverProfileChanges = async (req, res, next) => {
  try {
    const { fullName, phone, profilePicture, licenseNumber, licenseExpiry, vehicle, pricing, documents } = req.body;
    const driver = await Driver.findOne({ userId: req.userId });

    if (!driver) {
      return res.status(404).json({ message: "Driver profile not found" });
    }

    const pendingProfile = {
      user: { fullName, phone, profilePicture: await storeImage(profilePicture, req) },
      licenseNumber,
      licenseExpiry,
      vehicle: {
        plate: vehicle?.plate,
        make: vehicle?.make,
        model: vehicle?.model,
        year: vehicle?.year,
        color: vehicle?.color,
        type: vehicle?.type,
        seats: vehicle?.seats
      },
      pricing: {
        economyPerKm: pricing?.economyPerKm,
        vipPerKm: pricing?.vipPerKm
      },
      documents: await storeImages(documents, req)
    };

    if (!pendingProfile.licenseNumber || !pendingProfile.vehicle.plate) {
      return res.status(400).json({ message: "License number and vehicle plate are required" });
    }
    if (!normalizePhone(phone)) {
      return res.status(400).json({ message: "Phone must be 9 digits beginning with 6" });
    }
    pendingProfile.user.phone = normalizePhone(phone);

    driver.pendingProfile = pendingProfile;
    driver.profileChangeStatus = "pending";
    driver.profileChangeSubmittedAt = new Date();
    driver.profileChangeReviewedAt = undefined;
    await driver.save();

    res.json({ message: "Changes submitted for admin approval", driver });
  } catch (error) {
    next(error);
  }
};

export const updateDriverLocation = async (req, res, next) => {
  try {
    const { latitude, longitude } = req.body;

    const driver = await Driver.findOneAndUpdate(
      { userId: req.userId },
      {
        location: { latitude, longitude }
      },
      { new: true }
    );

    // Emit location update via socket
    if (req.io) {
      req.io.to("driver").emit("driver_location_updated", {
        driverId: req.userId,
        location: { latitude, longitude }
      });
    }

    res.json({ message: "Location updated", driver });
  } catch (error) {
    next(error);
  }
};

export const toggleOnlineStatus = async (req, res, next) => {
  try {
    const { isOnline } = req.body;

    const driver = await Driver.findOneAndUpdate(
      { userId: req.userId },
      { isOnline },
      { new: true }
    );

    res.json({
      message: `Driver ${isOnline ? "online" : "offline"}`,
      driver
    });
  } catch (error) {
    next(error);
  }
};

export const getAvailableTrips = async (req, res, next) => {
  try {
    const trips = await Trip.find({
      status: "requested",
      $or: [{ paymentStatus: "successful" }, { paymentStatus: { $exists: false } }]
    })
      .populate("passengerId", "fullName phone profilePicture")
      .limit(20);

    res.json({ trips });
  } catch (error) {
    next(error);
  }
};

export const getAvailableDrivers = async (req, res, next) => {
  try {
    const filter = { isOnline: true, isVerified: true };
    const drivers = await Driver.find(filter)
      .select("userId vehicle pricing documents.vehiclePhoto isOnline isVerified location")
      .populate("userId", "fullName phone profilePicture averageRating totalRatings")
      .limit(20);

    res.json({ drivers });
  } catch (error) {
    next(error);
  }
};

export const getDriverStats = async (req, res, next) => {
  try {
    const driver = await Driver.findOne({ userId: req.userId });

    if (!driver) {
      return res.status(404).json({ message: "Driver not found" });
    }

    const completedTrips = await Trip.countDocuments({
      driverId: req.userId,
      status: "completed"
    });

    res.json({
      stats: {
        totalTrips: driver.totalTrips,
        completedTrips,
        acceptanceRate: driver.acceptanceRate,
        cancellationRate: driver.cancellationRate,
        isOnline: driver.isOnline
      }
    });
  } catch (error) {
    next(error);
  }
};

export const getDriverWallet = async (req, res, next) => {
  try {
    const [trips, approvedWithdrawals, pendingWithdrawals, withdrawals] = await Promise.all([
      Trip.find({ driverId: req.userId, status: "completed" }).sort({ completedAt: -1 }).limit(50),
      Withdrawal.find({ driverId: req.userId, status: "approved" }),
      Withdrawal.find({ driverId: req.userId, status: "pending" }),
      Withdrawal.find({ driverId: req.userId }).sort({ createdAt: -1 }).limit(20)
    ]);
    const totalEarnings = trips.reduce((sum, trip) => sum + Number(trip.fareAmount || 0), 0);
    const withdrawn = approvedWithdrawals.reduce((sum, withdrawal) => sum + withdrawal.amount, 0);
    const pending = pendingWithdrawals.reduce((sum, withdrawal) => sum + withdrawal.amount, 0);

    res.json({
      wallet: {
        totalEarnings,
        withdrawn,
        pendingWithdrawals: pending,
        availableBalance: Math.max(0, totalEarnings - withdrawn - pending),
        completedTrips: trips.length,
        trips,
        withdrawals
      }
    });
  } catch (error) {
    next(error);
  }
};

export const requestWithdrawal = async (req, res, next) => {
  try {
    const amount = Number(req.body.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      return res.status(400).json({ message: "Enter a valid withdrawal amount" });
    }

    const [trips, approvedWithdrawals, pendingWithdrawals] = await Promise.all([
      Trip.find({ driverId: req.userId, status: "completed" }).select("fareAmount"),
      Withdrawal.find({ driverId: req.userId, status: "approved" }).select("amount"),
      Withdrawal.find({ driverId: req.userId, status: "pending" }).select("amount")
    ]);
    const earnings = trips.reduce((sum, trip) => sum + Number(trip.fareAmount || 0), 0);
    const committed = [...approvedWithdrawals, ...pendingWithdrawals].reduce((sum, withdrawal) => sum + withdrawal.amount, 0);
    const available = earnings - committed;
    if (amount > available) {
      return res.status(400).json({ message: "Withdrawal amount exceeds your available earnings" });
    }

    const withdrawal = await Withdrawal.create({ driverId: req.userId, amount });
    res.status(201).json({ message: "Withdrawal submitted for admin approval", withdrawal });
  } catch (error) {
    next(error);
  }
};
