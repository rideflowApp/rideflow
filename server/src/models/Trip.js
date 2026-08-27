import mongoose from "mongoose";

const tripSchema = new mongoose.Schema(
  {
    passengerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    driverId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },

    pickup: {
      address: {
        type: String,
        required: true
      },

      coordinates: {
        latitude: Number,
        longitude: Number
      }
    },

    destination: {
      address: {
        type: String,
        required: true
      },

      coordinates: {
        latitude: Number,
        longitude: Number
      }
    },

    distanceKm: {
      type: Number,
      default: 0
    },

    durationMin: {
      type: Number,
      default: 0
    },

    rideType: {
      type: String,
      enum: ["basic", "lux"],
      default: "basic"
    },

    fareAmount: {
      type: Number,
      default: 0
    },

    paymentMethod: {
      type: String,
      enum: ["mtn_momo", "orange_money"],
      required: true
    },

    paymentStatus: {
      type: String,
      enum: ["pending", "successful", "failed"],
      default: "pending"
    },

    paymentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Payment",
      default: null
    },

    status: {
      type: String,
      enum: [
        "requested",
        "accepted",
        "driver_arriving",
        "passenger_picked_up",
        "in_transit",
        "pending_passenger_confirmation",
        "completed",
        "cancelled"
      ],
      default: "requested"
    },

    acceptedAt: Date,
    completedAt: Date
  },
  {
    timestamps: true
  }
);

const Trip = mongoose.model("Trip", tripSchema);

export default Trip;