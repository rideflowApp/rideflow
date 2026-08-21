import mongoose from "mongoose";
import env from "./env.js";

const connectDatabase = async (attempt = 1) => {
  if (!env.MONGODB_URI) {
    throw new Error("MONGODB_URI is missing. Add a MongoDB connection string to server/.env.");
  }

  try {
    await mongoose.connect(env.MONGODB_URI, {
      serverSelectionTimeoutMS: 10000,
      connectTimeoutMS: 10000,
      family: 4
    });

    console.log("=================================");
    console.log("MongoDB connected");
    console.log("=================================");
  } catch (error) {
    await mongoose.disconnect().catch(() => {});

    if (attempt < 3) {
      console.error(`MongoDB connection attempt ${attempt} failed: ${error.message}`);
      console.error("Retrying MongoDB connection in 3 seconds...");
      await new Promise((resolve) => setTimeout(resolve, 3000));
      return connectDatabase(attempt + 1);
    }

    const message = error.message || "Unknown MongoDB connection error";
    if (/ENOTFOUND|querySrv|ECONNREFUSED/i.test(message)) {
      throw new Error(`${message}. Check the Atlas hostname/DNS, or start the local MongoDB service and set MONGODB_URI=mongodb://127.0.0.1:27017/ride_hailing.`);
    }
    if (/whitelist|IP|not authorized|authentication failed/i.test(message)) {
      throw new Error(`${message}. In MongoDB Atlas, add this machine's public IP under Network Access and verify the database user credentials.`);
    }
    throw new Error(`${message}. Verify MONGODB_URI and MongoDB network access in server/.env.`);
  }
};

export default connectDatabase;