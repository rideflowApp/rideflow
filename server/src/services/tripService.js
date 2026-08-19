import Trip from "../models/Trip.js";
import Driver from "../models/Driver.js";
import { calculateFare } from "../utils/fare.js";

export const findAvailableDrivers = async (pickupLocation, rideType = "basic") => {
  // Find drivers within reasonable distance (simplified - radius check)
  const drivers = await Driver.find({
    isOnline: true,
    isVerified: true,
    "vehicle.type": rideType
  }).populate("userId", "fullName phone profilePicture averageRating");

  return drivers;
};

export const requestTripNotification = async (trip, io) => {
  // Notify all online drivers about new trip request
  const drivers = await findAvailableDrivers(trip.pickup, trip.rideType);
  const notifiedDrivers = trip.driverId
    ? drivers.filter((driver) => String(driver.userId?._id) === String(trip.driverId))
    : drivers;

  notifiedDrivers.forEach((driver) => {
    io.to("driver").emit("ride_requested", {
      trip: {
        _id: trip._id,
        pickup: trip.pickup,
        dropoff: trip.destination,
        distanceKm: trip.distanceKm,
        durationMin: trip.durationMin,
        fareAmount: trip.fareAmount,
        passenger: trip.passengerId
      }
    });
  });
};

export const matchDriver = async (tripId, io) => {
  const trip = await Trip.findById(tripId);

  if (!trip || trip.status !== "requested") {
    return null;
  }

  const drivers = await findAvailableDrivers(trip.pickup, trip.rideType);

  if (drivers.length === 0) {
    // No available drivers
    return null;
  }

  // Simple matching: pick the highest rated driver
  const matchedDriver = drivers.reduce((prev, current) =>
    prev.userId.averageRating > current.userId.averageRating ? prev : current
  );

  return matchedDriver;
};

export const calculateTripDuration = async (startLat, startLng, endLat, endLng) => {
  // Simplified - in real app, use Google Maps API
  const lat1 = startLat * (Math.PI / 180);
  const lat2 = endLat * (Math.PI / 180);
  const deltaLat = (endLat - startLat) * (Math.PI / 180);
  const deltaLng = (endLng - startLng) * (Math.PI / 180);

  const a =
    Math.sin(deltaLat / 2) * Math.sin(deltaLat / 2) +
    Math.cos(lat1) *
      Math.cos(lat2) *
      Math.sin(deltaLng / 2) *
      Math.sin(deltaLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distanceKm = 6371 * c;

  // Estimate 5 minutes per km
  const durationMin = Math.ceil(distanceKm * 5);

  return { distanceKm: Math.round(distanceKm * 10) / 10, durationMin };
};
