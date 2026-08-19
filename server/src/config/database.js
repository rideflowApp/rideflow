import mongoose from "mongoose";
import env from "./env.js";

const connectDatabase = async () => {
  try {
    await mongoose.connect(env.MONGODB_URI);

    console.log("=================================");
    console.log("MongoDB Atlas connected");
    console.log("=================================");
  } catch (error) {
    console.error("MongoDB Atlas connection failed:");
    console.error(error.message);
    throw error;
  }
};

export default connectDatabase;