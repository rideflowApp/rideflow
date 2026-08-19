import mongoose from "mongoose";
import User from "../models/User.js";
import Driver from "../models/Driver.js";
import connectDatabase from "../config/database.js";

const seedDatabase = async () => {
  try {
    await connectDatabase();

    // Clear existing data
    await User.deleteMany({});
    await Driver.deleteMany({});

    console.log("Creating sample users...");

    // Create sample passenger
    const passenger = await User.create({
      fullName: "John Doe",
      email: "john@example.com",
      phone: "+237123456789",
      password: "password123",
      role: "passenger",
      isVerified: true,
      averageRating: 4.8
    });

    // Create sample driver
    const driver = await User.create({
      fullName: "Martin Ekome",
      email: "martin@example.com",
      phone: "+237987654321",
      password: "password123",
      role: "driver",
      isVerified: true,
      averageRating: 4.9
    });

    // Create driver profile
    await Driver.create({
      userId: driver._id,
      licenseNumber: "DL123456",
      vehicle: {
        plate: "CM-123-ABC",
        make: "Toyota",
        model: "Corolla",
        year: 2022,
        type: "basic",
        seats: 4
      },
      pricing: {
        economyPerKm: 250,
        vipPerKm: 500
      },
      isOnline: true,
      isVerified: true,
      totalTrips: 150,
      acceptanceRate: 98
    });

    // Create admin
    const admin = await User.create({
      fullName: "Admin User",
      email: "admin@rideflow.com",
      phone: "+237999999999",
      password: "admin123",
      role: "admin",
      isVerified: true
    });

    console.log("✅ Database seeded successfully!");
    console.log("\nTest credentials:");
    console.log("Passenger - Email: john@example.com | Password: password123");
    console.log("Driver - Email: martin@example.com | Password: password123");
    console.log("Admin - Email: admin@rideflow.com | Password: admin123");

    process.exit(0);
  } catch (error) {
    console.error("❌ Seeding failed:", error);
    process.exit(1);
  }
};

seedDatabase();
