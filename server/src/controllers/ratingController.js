import Rating from "../models/Rating.js";
import User from "../models/User.js";
import Trip from "../models/Trip.js";

export const createRating = async (req, res, next) => {
  try {
    const { tripId, revieweeId, stars, comment } = req.body;

    // Check if trip exists and is completed
    const trip = await Trip.findById(tripId);
    if (!trip || trip.status !== "completed") {
      return res.status(400).json({ message: "Invalid trip" });
    }

    // Check if rating already exists
    const existingRating = await Rating.findOne({ tripId, reviewerId: req.userId });
    if (existingRating) {
      return res.status(400).json({ message: "Rating already exists for this trip" });
    }

    const rating = await Rating.create({
      tripId,
      reviewerId: req.userId,
      revieweeId,
      stars,
      comment
    });

    // Update user's average rating
    const ratings = await Rating.find({ revieweeId });
    const averageRating =
      ratings.reduce((sum, r) => sum + r.stars, 0) / ratings.length;

    await User.findByIdAndUpdate(revieweeId, {
      averageRating,
      totalRatings: ratings.length
    });

    res.status(201).json({
      message: "Rating submitted",
      rating
    });
  } catch (error) {
    next(error);
  }
};

export const getRating = async (req, res, next) => {
  try {
    const rating = await Rating.findById(req.params.id)
      .populate("reviewerId", "fullName profilePicture")
      .populate("revieweeId", "fullName profilePicture");

    if (!rating) {
      return res.status(404).json({ message: "Rating not found" });
    }

    res.json({ rating });
  } catch (error) {
    next(error);
  }
};

export const getUserRatings = async (req, res, next) => {
  try {
    const ratings = await Rating.find({ revieweeId: req.params.userId })
      .populate("reviewerId", "fullName profilePicture")
      .sort({ createdAt: -1 });

    res.json({ ratings });
  } catch (error) {
    next(error);
  }
};
