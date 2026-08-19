import mongoose from "mongoose";

const ratingSchema = new mongoose.Schema(
  {
    tripId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Trip",
      required: true
    },

    reviewerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    revieweeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    stars: {
      type: Number,
      required: true,
      min: 1,
      max: 5
    },

    comment: {
      type: String,
      maxlength: 1000,
      default: ""
    }
  },
  {
    timestamps: true
  }
);

const Rating = mongoose.model("Rating", ratingSchema);

export default Rating;
