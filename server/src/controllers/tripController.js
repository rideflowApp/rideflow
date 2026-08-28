import Trip from "../models/Trip.js";
import Driver from "../models/Driver.js";
import User from "../models/User.js";
import { calculateFare } from "../utils/fare.js";
import { calculateRoute } from "../services/tripService.js";

export const createTrip = async (req, res, next) => {
  try {
    const { pickup, destination, driverId, rideType, paymentMethod } =
      req.body;

    if (!["mtn_momo", "orange_money"].includes(paymentMethod)) {
      return res.status(400).json({ message: "Choose MTN MoMo or Orange Money before booking" });
    }

    const selectedDriver = driverId
      ? await Driver.findOne({ userId: driverId, isVerified: true })
      : null;
    const perKmRate = rideType === "lux"
      ? selectedDriver?.pricing?.vipPerKm
      : selectedDriver?.pricing?.economyPerKm;
    const { distanceKm, durationMin } = await calculateRoute(pickup, destination);
    const fareAmount = calculateFare(distanceKm, durationMin, rideType, perKmRate || undefined);

    const trip = await Trip.create({
      passengerId: req.userId,
      driverId: driverId || null,
      pickup,
      destination,
      distanceKm,
      durationMin,
      rideType,
      paymentMethod,
      fareAmount,
      status: "requested"
    });

    res.status(201).json({
      message: "Trip created",
      trip
    });
  } catch (error) {
    next(error);
  }
};

export const estimateTripFare = async (req, res, next) => {
  try {
    const { driverId, pickup, destination, rideType } = req.body;
    const selectedDriver = driverId
      ? await Driver.findOne({ userId: driverId, isVerified: true })
      : null;
    const perKmRate = rideType === "lux"
      ? selectedDriver?.pricing?.vipPerKm
      : selectedDriver?.pricing?.economyPerKm;
    const { distanceKm, durationMin } = await calculateRoute(pickup, destination);
    const fareAmount = calculateFare(distanceKm, durationMin, rideType, perKmRate || undefined);
    res.json({ fareAmount, distanceKm, durationMin });
  } catch (error) {
    next(error);
  }
};

export const getTrip = async (req, res, next) => {
  try {
    const trip = await Trip.findById(req.params.id)
      .populate("passengerId", "fullName phone profilePicture averageRating")
      .populate("driverId", "fullName phone profilePicture averageRating");

    if (!trip) {
      return res.status(404).json({ message: "Trip not found" });
    }

    const driverProfile = trip.driverId
      ? await Driver.findOne({ userId: trip.driverId }).select("location vehicle pricing documents.vehiclePhoto")
      : null;
    const tripData = trip.toObject();
    tripData.driverLocation = driverProfile?.location || null;
    tripData.driverVehicle = driverProfile?.vehicle
      ? { ...driverProfile.vehicle.toObject(), vehiclePhoto: driverProfile.documents?.vehiclePhoto || null }
      : null;

    res.json({ trip: tripData });
  } catch (error) {
    next(error);
  }
};

export const getUserTrips = async (req, res, next) => {
  try {
    const user = await User.findById(req.userId).select("role");
    const ownerField = user?.role === "driver" ? "driverId" : "passengerId";
    const trips = await Trip.find({ [ownerField]: req.userId })
      .populate("passengerId", "fullName phone profilePicture")
      .populate("driverId", "fullName phone profilePicture averageRating")
      .sort({ createdAt: -1 })
      .limit(50);

    res.json({ trips });
  } catch (error) {
    next(error);
  }
};

export const acceptTrip = async (req, res, next) => {
  try {
    const trip = await Trip.findById(req.params.id);

    if (!trip) {
      return res.status(404).json({ message: "Trip not found" });
    }

    if (trip.status !== "requested") {
      return res.status(400).json({ message: "Trip cannot be accepted" });
    }

    if (trip.paymentStatus !== "successful") {
      return res.status(402).json({ message: "Payment must be verified before accepting this trip" });
    }

    if (trip.driverId && String(trip.driverId) !== String(req.userId)) {
      return res.status(403).json({ message: "This trip was assigned to another driver" });
    }

    trip.driverId = req.userId;
    trip.status = "accepted";
    trip.acceptedAt = new Date();
    await trip.save();

    req.io?.to(`passenger:${trip.passengerId}`).emit("trip_status_updated", {
      tripId: trip._id,
      trip
    });

    res.json({
      message: "Trip accepted",
      trip
    });
  } catch (error) {
    next(error);
  }
};

export const updateTripStatus = async (req, res, next) => {
  try {
    const { status } = req.body;

    const allowedTransitions = {
      accepted: "driver_arriving",
      driver_arriving: "passenger_picked_up",
      passenger_picked_up: "in_transit",
      in_transit: "pending_passenger_confirmation"
    };

    const trip = await Trip.findById(req.params.id);

    if (!trip) {
      return res.status(404).json({ message: "Trip not found" });
    }

    if (String(trip.driverId) !== String(req.userId)) {
      return res.status(403).json({ message: "Only the assigned driver can update this trip" });
    }

    if (allowedTransitions[trip.status] !== status) {
      return res.status(400).json({ message: "Invalid trip status transition" });
    }

    trip.status = status;

    await trip.save();

    req.io?.to(`passenger:${trip.passengerId}`).emit("trip_status_updated", {
      tripId: trip._id,
      trip
    });

    res.json({
      message: "Trip status updated",
      trip
    });
  } catch (error) {
    next(error);
  }
};

export const confirmTripCompletion = async (req, res, next) => {
  try {
    const trip = await Trip.findById(req.params.id);

    if (!trip) {
      return res.status(404).json({ message: "Trip not found" });
    }

    if (String(trip.passengerId) !== String(req.userId)) {
      return res.status(403).json({ message: "Only the passenger can confirm trip completion" });
    }

    if (trip.status !== "pending_passenger_confirmation") {
      return res.status(400).json({ message: "This trip is not waiting for confirmation" });
    }

    trip.status = "completed";
    trip.completedAt = new Date();
    await trip.save();

    req.io?.to(`driver:${trip.driverId}`).emit("trip_status_updated", {
      tripId: trip._id,
      trip
    });

    res.json({ message: "Trip completed", trip });
  } catch (error) {
    next(error);
  }
};

export const cancelTrip = async (req, res, next) => {
  try {
    const trip = await Trip.findByIdAndUpdate(
      req.params.id,
      { status: "cancelled" },
      { new: true }
    );

    if (!trip) {
      return res.status(404).json({ message: "Trip not found" });
    }

    res.json({
      message: "Trip cancelled",
      trip
    });
  } catch (error) {
    next(error);
  }
};
