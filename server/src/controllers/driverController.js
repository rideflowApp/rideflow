import Driver from "../models/Driver.js";
import User from "../models/User.js";
import Trip from "../models/Trip.js";
import { storeImage, storeImages } from "../utils/fileStorage.js";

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
    const trips = await Trip.find({ status: "requested" })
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
      .select("userId vehicle pricing isOnline isVerified location")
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
