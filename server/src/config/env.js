import dotenv from "dotenv";

dotenv.config();

const env = {
  NODE_ENV: process.env.NODE_ENV || "development",

  PORT: Number(process.env.PORT || 5000),

  CLIENT_URL:
    process.env.CLIENT_URL || "http://localhost:5173",

  MONGODB_URI:
    process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/ride_hailing",

  JWT_SECRET:
    process.env.JWT_SECRET,

  JWT_EXPIRES_IN:
    process.env.JWT_EXPIRES_IN || "7d",

  ALLOW_PAYMENT_BYPASS: process.env.ALLOW_PAYMENT_BYPASS === "true",

  FLUTTERWAVE_CLIENT_ID: process.env.FLUTTERWAVE_CLIENT_ID,

  FLUTTERWAVE_CLIENT_SECRET: process.env.FLUTTERWAVE_CLIENT_SECRET,

  FLUTTERWAVE_ENCRYPTION_KEY: process.env.FLUTTERWAVE_ENCRYPTION_KEY,

  FLUTTERWAVE_API_URL: process.env.FLUTTERWAVE_API_URL || "https://developersandbox-api.flutterwave.com",

  FLUTTERWAVE_TOKEN_URL: process.env.FLUTTERWAVE_TOKEN_URL || "https://idp.flutterwave.com/realms/flutterwave/protocol/openid-connect/token",

  FLUTTERWAVE_REDIRECT_URL:
    process.env.FLUTTERWAVE_REDIRECT_URL || `${process.env.CLIENT_URL || "http://localhost:5173"}/payment/callback`,

  FARES: {
    BASE: Number(process.env.BASE_FARE || 500),
    PER_KM: Number(process.env.RATE_PER_KM || 250),
    PER_MIN: Number(process.env.RATE_PER_MIN || 50),
    LUX_MULTIPLIER: Number(process.env.LUX_MULTIPLIER || 1.5)
  }
};

export default env;