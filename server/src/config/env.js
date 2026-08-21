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

  FARES: {
    BASE: Number(process.env.BASE_FARE || 500),
    PER_KM: Number(process.env.RATE_PER_KM || 250),
    PER_MIN: Number(process.env.RATE_PER_MIN || 50),
    LUX_MULTIPLIER: Number(process.env.LUX_MULTIPLIER || 1.5)
  }
};

export default env;