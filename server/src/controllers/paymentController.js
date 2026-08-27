import Payment from "../models/Payment.js";
import { randomUUID } from "node:crypto";
import Trip from "../models/Trip.js";
import User from "../models/User.js";
import env from "../config/env.js";
import { normalizePhone } from "../utils/phone.js";
import { requestTripNotification } from "../services/tripService.js";

let accessToken = null;
let accessTokenExpiresAt = 0;

const getAccessToken = async () => {
  if (!env.FLUTTERWAVE_CLIENT_ID || !env.FLUTTERWAVE_CLIENT_SECRET) {
    const error = new Error("Flutterwave is not configured. Add FLUTTERWAVE_CLIENT_ID and FLUTTERWAVE_CLIENT_SECRET to server/.env.");
    error.status = 503;
    throw error;
  }
  if (accessToken && Date.now() < accessTokenExpiresAt) return accessToken;

  const response = await fetch(env.FLUTTERWAVE_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: env.FLUTTERWAVE_CLIENT_ID,
      client_secret: env.FLUTTERWAVE_CLIENT_SECRET,
      grant_type: "client_credentials"
    })
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.access_token) {
    const error = new Error(data.message || "Flutterwave OAuth authentication failed");
    error.status = response.status >= 400 ? response.status : 502;
    throw error;
  }
  accessToken = data.access_token;
  accessTokenExpiresAt = Date.now() + Math.max(60, Number(data.expires_in || 600) - 60) * 1000;
  return accessToken;
};

const flutterwaveRequest = async (path, options = {}) => {
  const token = await getAccessToken();
  const response = await fetch(`${env.FLUTTERWAVE_API_URL}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "X-Trace-Id": `rideflow-${randomUUID()}`,
      ...(options.headers || {})
    }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.status === "failed" || data.status === "error") {
    const error = new Error(data.message || data.error?.message || "Flutterwave request failed");
    error.status = response.status >= 400 ? response.status : 502;
    throw error;
  }
  return data;
};

const sameAmount = (first, second) => Math.abs(Number(first) - Number(second)) < 0.01;

export const initializePayment = async (req, res, next) => {
  let stage = "validating payment request";
  try {
    const { tripId, phoneNumber } = req.body;
    const phone = normalizePhone(phoneNumber);
    if (!phone) return res.status(400).json({ message: "Enter a valid Cameroon mobile money number" });

    stage = "loading trip";
    const trip = await Trip.findOne({ _id: tripId, passengerId: req.userId });
    if (!trip) return res.status(404).json({ message: "Trip not found" });
    if (trip.status === "cancelled") return res.status(400).json({ message: "Cancelled trips cannot be paid" });
    if (trip.paymentStatus === "successful") return res.status(400).json({ message: "This trip is already paid" });

    stage = "loading passenger";
    const user = await User.findById(req.userId).select("fullName email phone");
    if (!user?.email) return res.status(400).json({ message: "Your account needs an email address before payment" });
    const txRef = `rf-${trip._id}-${Date.now().toString(36)}`;
    stage = "creating local payment";
    const payment = await Payment.findOneAndUpdate(
      { tripId: trip._id },
      { passengerId: req.userId, amount: trip.fareAmount, currency: "XAF", paymentMethod: trip.paymentMethod, txRef, status: "pending" },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );

    stage = "creating Flutterwave customer";
    const customerResult = await flutterwaveRequest("/customers", {
      method: "POST",
      body: JSON.stringify({
        email: user?.email,
        name: { first: user?.fullName?.split(" ")[0] || "RideFlow", last: user?.fullName?.split(" ").slice(1).join(" ") || "Passenger" },
        phone: { country_code: "237", number: phone.replace("+237", "") }
      })
    });
    const customerId = customerResult.data?.id;
    if (!customerId) throw Object.assign(new Error("Flutterwave did not return a customer ID"), { status: 502 });
    stage = "creating Flutterwave payment method";
    const paymentMethodResult = await flutterwaveRequest("/payment-methods", {
      method: "POST",
      headers: { "X-Idempotency-Key": `pm-${payment._id}` },
      body: JSON.stringify({
        type: "mobile_money",
        mobile_money: {
          country_code: "237",
          network: trip.paymentMethod === "orange_money" ? "ORANGE" : "MTN",
          phone_number: phone.replace("+237", "")
        }
      })
    });
    const paymentMethodId = paymentMethodResult.data?.id;
    if (!paymentMethodId) throw Object.assign(new Error("Flutterwave did not return a payment method ID"), { status: 502 });
    stage = "creating Flutterwave charge";
    const chargeResult = await flutterwaveRequest("/charges", {
      method: "POST",
      headers: { "X-Idempotency-Key": `charge-${payment._id}` },
      body: JSON.stringify({
        reference: txRef,
        currency: "XAF",
        customer_id: customerId,
        payment_method_id: paymentMethodId,
        amount: trip.fareAmount,
        redirect_url: env.FLUTTERWAVE_REDIRECT_URL,
        meta: { tripId: String(trip._id), paymentId: String(payment._id) }
      })
    });
    const charge = chargeResult.data || {};
    if (!charge.id) throw Object.assign(new Error("Flutterwave did not return a charge ID"), { status: 502 });
    payment.flutterwaveCustomerId = customerId;
    payment.flutterwavePaymentMethodId = paymentMethodId;
    payment.flutterwaveChargeId = charge.id;
    payment.providerStatus = charge.status;
    await payment.save();

    res.json({
      paymentId: payment._id,
      txRef,
      chargeId: charge.id,
      paymentLink: charge.next_action?.redirect_url?.url || null,
      paymentInstruction: charge.next_action?.payment_instruction?.note || null,
      status: charge.status
    });
  } catch (error) {
    error.message = `Payment initialization failed during ${stage}: ${error.message}`;
    next(error);
  }
};

export const verifyPayment = async (req, res, next) => {
  try {
    const { paymentId, transactionId, chargeId } = req.body;
    const payment = await Payment.findOne({ _id: paymentId, passengerId: req.userId });
    if (!payment) return res.status(404).json({ message: "Payment not found" });
    const trip = await Trip.findOne({ _id: payment.tripId, passengerId: req.userId });
    if (!trip) return res.status(404).json({ message: "Trip not found" });
    if (payment.status === "successful") return res.json({ message: "Payment already verified", payment, trip });

    const providerChargeId = chargeId || payment.flutterwaveChargeId || transactionId;
    if (!providerChargeId) return res.status(400).json({ message: "Flutterwave charge ID is required" });
    const result = await flutterwaveRequest(`/charges/${encodeURIComponent(providerChargeId)}`);
    const providerPayment = result.data || {};
    if (providerPayment.status !== "succeeded") {
      payment.providerStatus = providerPayment.status;
      payment.flutterwaveTransactionId = String(providerChargeId);
      payment.flutterwaveChargeId = String(providerChargeId);
      payment.providerResponse = providerPayment;
      await payment.save();
      return res.status(202).json({ message: "Payment is still pending", payment, trip });
    }
    const valid = providerPayment.status === "succeeded"
      && providerPayment.reference === payment.txRef
      && providerPayment.currency === payment.currency
      && sameAmount(providerPayment.amount, payment.amount)
      && (!payment.flutterwaveCustomerId || providerPayment.customer_id === payment.flutterwaveCustomerId);
    if (!valid) {
      payment.status = "failed";
      payment.providerStatus = providerPayment.status;
      payment.flutterwaveTransactionId = String(providerChargeId);
      payment.flutterwaveChargeId = String(providerChargeId);
      payment.providerResponse = providerPayment;
      await payment.save();
      return res.status(400).json({ message: "Flutterwave payment could not be verified" });
    }

    payment.status = "successful";
    payment.providerStatus = providerPayment.status;
    payment.flutterwaveTransactionId = String(providerChargeId);
    payment.flutterwaveChargeId = String(providerChargeId);
    payment.providerResponse = providerPayment;
    payment.paidAt = new Date();
    await payment.save();
    trip.paymentStatus = "successful";
    trip.paymentId = payment._id;
    await trip.save();
    await requestTripNotification(trip, req.io);

    res.json({ message: "Payment verified", payment, trip });
  } catch (error) {
    next(error);
  }
};

export const skipPayment = async (req, res, next) => {
  try {
    if (!env.ALLOW_PAYMENT_BYPASS) {
      return res.status(403).json({ message: "Payment bypass is disabled" });
    }

    const trip = await Trip.findOne({ _id: req.body.tripId, passengerId: req.userId });
    if (!trip) return res.status(404).json({ message: "Trip not found" });
    if (trip.status === "cancelled") return res.status(400).json({ message: "Cancelled trips cannot be skipped" });

    const payment = await Payment.findOneAndUpdate(
      { tripId: trip._id },
      {
        passengerId: req.userId,
        amount: trip.fareAmount,
        currency: "XAF",
        paymentMethod: trip.paymentMethod,
        txRef: `bypass-${trip._id}-${Date.now()}`,
        status: "successful",
        providerStatus: "bypassed",
        paidAt: new Date()
      },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );

    if (trip.paymentStatus !== "successful") {
      trip.paymentStatus = "successful";
      trip.paymentId = payment._id;
      await trip.save();
      await requestTripNotification(trip, req.io);
    }

    res.json({ message: "Payment skipped for development", payment, trip });
  } catch (error) {
    next(error);
  }
};