import mongoose from "mongoose";

const driverSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true
    },

    licenseNumber: {
      type: String,
      required: true,
      unique: true
    },

    licenseExpiry: Date,

    vehicle: {
      plate: {
        type: String,
        required: true,
        unique: true
      },

      make: String,
      model: String,
      year: Number,
      color: String,
      type: {
        type: String,
        enum: ["basic", "lux"],
        default: "basic"
      },
      seats: {
        type: Number,
        default: 4
      }
    },

    isOnline: {
      type: Boolean,
      default: false
    },

    isVerified: {
      type: Boolean,
      default: false
    },

    profileChangeStatus: {
      type: String,
      enum: ["none", "pending", "rejected"],
      default: "none"
    },

    pendingProfile: {
      type: mongoose.Schema.Types.Mixed,
      default: null
    },

    profileChangeSubmittedAt: Date,
    profileChangeReviewedAt: Date,

    location: {
      latitude: Number,
      longitude: Number
    },

    pricing: {
      economyPerKm: {
        type: Number,
        default: 250,
        min: 0
      },
      vipPerKm: {
        type: Number,
        default: 500,
        min: 0
      }
    },

    documents: {
      licensePhoto: String,
      vehiclePhoto: String,
      insuranceDocument: String
    },

    totalTrips: {
      type: Number,
      default: 0
    },

    acceptanceRate: {
      type: Number,
      default: 100
    },

    cancellationRate: {
      type: Number,
      default: 0
    }
  },
  {
    timestamps: true
  }
);

const Driver = mongoose.model("Driver", driverSchema);

export default Driver;
