import User from "../models/User.js";
import Driver from "../models/Driver.js";
import { generateToken } from "../utils/token.js";
import env from "../config/env.js";
import { storeImage } from "../utils/fileStorage.js";
import { normalizePhone } from "../utils/phone.js";

export const register = async (req, res, next) => {
  try {
    const { fullName, email, phone, password, role, driver } = req.body;
    const normalizedPhone = normalizePhone(phone);

    // Validation
    if (!fullName || !email || !phone || !password) {
      return res.status(400).json({ message: "All fields are required" });
    }

    if (!normalizedPhone) {
      return res.status(400).json({ message: "Phone must be 9 digits beginning with 6" });
    }

    if (fullName.trim().length < 3) {
      return res.status(400).json({ message: "Name must be at least 3 characters" });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters" });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ message: "Invalid email format" });
    }

    if (role === "driver" && (!driver?.licenseNumber || !driver?.vehiclePlate || !driver?.economyPerKm || !driver?.vipPerKm || !driver?.profilePicture || !driver?.vehiclePhoto)) {
      return res.status(400).json({ message: "Driver license, vehicle plate, price per km for both tiers, profile picture, and car picture are required" });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ $or: [{ email: email.toLowerCase() }, { phone: normalizedPhone }] });
    if (existingUser) {
      if (existingUser.email === email.toLowerCase()) {
        return res.status(400).json({ message: "Email already registered" });
      }
      return res.status(400).json({ message: "Phone number already registered" });
    }

    // Create user
    const profilePicture = await storeImage(role === "driver" ? driver?.profilePicture : undefined, req);
    const user = await User.create({
      fullName: fullName.trim(),
      email: email.toLowerCase(),
      phone: normalizedPhone,
      password,
      role: role || "passenger",
      profilePicture
    });

    // If driver role, create driver record
    let driverProfile = null;
    if (role === "driver" && driver) {
      if (!driver.licenseNumber || !driver.vehiclePlate) {
        return res.status(400).json({ message: "License number and vehicle plate required for drivers" });
      }

      driverProfile = await Driver.create({
        userId: user._id,
        licenseNumber: driver.licenseNumber,
        vehicle: {
          plate: driver.vehiclePlate,
          make: driver.vehicleMake || "Unknown",
          model: driver.vehicleModel || "Unknown",
          type: driver.vehicleType || "basic"
        },
        pricing: {
          economyPerKm: Number(driver.economyPerKm) || 250,
          vipPerKm: Number(driver.vipPerKm) || 500
        },
        documents: {
          vehiclePhoto: await storeImage(driver.vehiclePhoto, req)
        }
      });
    }

    const token = generateToken(user._id);

    res.status(201).json({
      message: "Registration successful",
      user: {
        _id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        profilePicture: user.profilePicture,
        phone: user.phone,
        city: user.city,
        language: user.language,
        driverApproved: role !== "driver" || Boolean(driverProfile?.isVerified)
      },
      token
    });
  } catch (error) {
    console.error("Registration error:", error);
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res
        .status(400)
        .json({ message: "Email and password are required" });
    }

    // Find by email or phone and explicitly select password
    const identifier = email.trim();
    const normalizedIdentifier = normalizePhone(identifier);
    const user = await User.findOne({
      $or: [{ email: identifier.toLowerCase() }, ...(normalizedIdentifier ? [{ phone: normalizedIdentifier }] : [])]
    }).select("+password");
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    if (!user.isActive) {
      return res.status(403).json({ message: "Account is inactive" });
    }

    const driverProfile = user.role === "driver" ? await Driver.findOne({ userId: user._id }).select("isVerified") : null;
    const token = generateToken(user._id);

    res.json({
      message: "Login successful",
      user: {
        _id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        averageRating: user.averageRating,
        phone: user.phone,
        city: user.city,
        language: user.language,
        profilePicture: user.profilePicture,
        driverApproved: user.role !== "driver" || Boolean(driverProfile?.isVerified)
      },
      token
    });
  } catch (error) {
    next(error);
  }
};

export const getProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json({
      user: {
        _id: user._id,
        fullName: user.fullName,
        email: user.email,
        phone: user.phone,
        role: user.role,
        profilePicture: user.profilePicture,
        averageRating: user.averageRating
      }
    });
  } catch (error) {
    next(error);
  }
};

export const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: "Current and new passwords are required" });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ message: "New password must be at least 6 characters" });
    }

    const user = await User.findById(req.userId).select("+password");
    if (!user || !(await user.comparePassword(currentPassword))) {
      return res.status(401).json({ message: "Current password is incorrect" });
    }

    user.password = newPassword;
    await user.save();
    res.json({ message: "Password changed successfully" });
  } catch (error) {
    next(error);
  }
};

export const updateProfile = async (req, res, next) => {
  try {
    const { fullName, email, phone, city, language, profilePicture } = req.body;
    const normalizedPhone = normalizePhone(phone);
    if (!normalizedPhone) {
      return res.status(400).json({ message: "Phone must be 9 digits beginning with 6" });
    }
    const storedProfilePicture = await storeImage(profilePicture, req);

    const user = await User.findByIdAndUpdate(
      req.userId,
      { fullName, email, phone: normalizedPhone, city, language, profilePicture: storedProfilePicture },
      { new: true }
    );

    res.json({
      message: "Profile updated",
      user: {
        _id: user._id,
        fullName: user.fullName,
        email: user.email,
        phone: user.phone,
        city: user.city,
        language: user.language,
        profilePicture: user.profilePicture,
        role: user.role
      }
    });
  } catch (error) {
    next(error);
  }
};
