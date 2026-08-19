import Driver from "../models/Driver.js";
import Trip from "../models/Trip.js";
import User from "../models/User.js";

export const getDriverStatus = async (userId) => {
  const driver = await Driver.findOne({ userId });

  if (!driver) {
    return null;
  }

  return {
    isOnline: driver.isOnline,
    isVerified: driver.isVerified,
    location: driver.location,
    totalTrips: driver.totalTrips,
    acceptanceRate: driver.acceptanceRate,
    cancellationRate: driver.cancellationRate
  };
};

export const updateDriverStats = async (userId) => {
  const driver = await Driver.findOne({ userId });

  if (!driver) {
    return;
  }

  const trips = await Trip.find({ driverId: userId });
  const completedTrips = trips.filter((t) => t.status === "completed").length;
  const cancelledTrips = trips.filter((t) => t.status === "cancelled").length;

  const acceptanceRate =
    trips.length > 0 ? Math.round(((trips.length - cancelledTrips) / trips.length) * 100) : 100;

  const cancellationRate =
    trips.length > 0 ? Math.round((cancelledTrips / trips.length) * 100) : 0;

  await Driver.findByIdAndUpdate(driver._id, {
    totalTrips: trips.length,
    acceptanceRate,
    cancellationRate
  });
};

export const getDriverRating = async (userId) => {
  const user = await User.findById(userId);

  return {
    averageRating: user.averageRating,
    totalRatings: user.totalRatings
  };
};

export const getDriverEarnings = async (userId, startDate, endDate) => {
  const trips = await Trip.find({
    driverId: userId,
    status: "completed",
    completedAt: { $gte: startDate, $lte: endDate }
  });

  const totalEarnings = trips.reduce((sum, trip) => sum + trip.fareAmount, 0);

  return {
    totalEarnings,
    tripCount: trips.length,
    averagePerTrip: trips.length > 0 ? Math.round(totalEarnings / trips.length) : 0
  };
};
