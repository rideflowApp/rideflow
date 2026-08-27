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

const directDistanceKm = (startLat, startLng, endLat, endLng) => {
  const latitudeDelta = (endLat - startLat) * (Math.PI / 180);
  const longitudeDelta = (endLng - startLng) * (Math.PI / 180);
  const latitudeOne = startLat * (Math.PI / 180);
  const latitudeTwo = endLat * (Math.PI / 180);
  const haversine = Math.sin(latitudeDelta / 2) ** 2 + Math.cos(latitudeOne) * Math.cos(latitudeTwo) * Math.sin(longitudeDelta / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
};

export const calculateRoute = async (pickup, destination) => {
  const start = pickup?.coordinates;
  const end = destination?.coordinates;
  const startLat = Number(start?.latitude);
  const startLng = Number(start?.longitude);
  const endLat = Number(end?.latitude);
  const endLng = Number(end?.longitude);

  if (![startLat, startLng, endLat, endLng].every(Number.isFinite)) {
    return { distanceKm: 0, durationMin: 0 };
  }

  try {
    const response = await fetch(`https://router.project-osrm.org/route/v1/driving/${startLng},${startLat};${endLng},${endLat}?overview=false&alternatives=true&continue_straight=false`);
    if (!response.ok) throw new Error("Route lookup failed");
    const data = await response.json();
    const route = data.routes?.reduce((shortest, candidate) => candidate.distance < shortest.distance ? candidate : shortest);
    if (route) {
      const routedDistanceKm = route.distance / 1000;
      const directDistance = directDistanceKm(startLat, startLng, endLat, endLng);
      if (routedDistanceKm <= directDistance * 2.5) {
        return { distanceKm: Number(routedDistanceKm.toFixed(1)), durationMin: Math.max(1, Math.ceil(route.duration / 60)) };
      }
      return { distanceKm: Number(directDistance.toFixed(1)), durationMin: Math.max(1, Math.ceil(directDistance * 3)) };
    }
  } catch {
    // Fall back to a coordinate-based estimate when routing is unavailable.
  }

  return calculateTripDuration(startLat, startLng, endLat, endLng);
};
