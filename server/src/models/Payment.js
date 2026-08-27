import mongoose from "mongoose";

const paymentSchema = new mongoose.Schema(
  {
    tripId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Trip",
      required: true,
      unique: true
    },
    passengerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    amount: {
      type: Number,
      required: true,
      min: 0
    },
    currency: {
      type: String,
      default: "XAF",
      enum: ["XAF"]
    },
    paymentMethod: {
      type: String,
      enum: ["mtn_momo", "orange_money"],
      required: true
    },
    txRef: {
      type: String,
      required: true,
      unique: true
    },
    flutterwaveTransactionId: String,
    flutterwaveChargeId: String,
    flutterwaveCustomerId: String,
    flutterwavePaymentMethodId: String,
    status: {
      type: String,
      enum: ["pending", "successful", "failed"],
      default: "pending"
    },
    providerStatus: String,
    paidAt: Date,
    providerResponse: mongoose.Schema.Types.Mixed
  },
  { timestamps: true }
);

const Payment = mongoose.model("Payment", paymentSchema);

export default Payment;