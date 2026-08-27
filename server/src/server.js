import express from "express";
import cors from "cors";
import helmet from "helmet";
import { createServer } from "http";
import { Server } from "socket.io";
import connectDatabase from "./config/database.js";
import env from "./config/env.js";
import User from "./models/User.js";
import { setupSocket } from "./socket.js";
import path from "path";
import { fileURLToPath } from "url";

// Import routes
import authRoutes from "./routes/authRoutes.js";
import tripRoutes from "./routes/tripRoutes.js";
import driverRoutes from "./routes/driverRoutes.js";
import ratingRoutes from "./routes/ratingRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";

// Initialize Express app and HTTP server
const app = express();
const currentFile = fileURLToPath(import.meta.url);
const currentDirectory = path.dirname(currentFile);
const server = createServer(app);
const allowedOrigin = (origin, callback) => {
  if (!origin || origin === env.CLIENT_URL || /^https:\/\/[\w-]+\.vercel\.app$/.test(origin)) {
    callback(null, true);
    return;
  }
  callback(new Error("Origin not allowed by CORS"));
};
const io = new Server(server, {
  cors: {
    origin: allowedOrigin,
    methods: ["GET", "POST"]
  }
});

// Middleware
app.use(helmet());
app.use(cors({ origin: allowedOrigin }));
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));
const uploadDirectory = path.resolve(currentDirectory, "..", "public", "uploads");
const crossOriginFileHeaders = {
  setHeaders: (response) => response.setHeader("Cross-Origin-Resource-Policy", "cross-origin")
};
app.use("/uploads", express.static(uploadDirectory, crossOriginFileHeaders));
app.use("/images", express.static(path.resolve(currentDirectory, "..", "..", "frontend", "public", "images"), crossOriginFileHeaders));
app.use("/images", express.static(uploadDirectory, crossOriginFileHeaders));

// Request logging middleware
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
  next();
});

// Make io accessible to routes
app.use((req, res, next) => {
  req.io = io;
  next();
});

// Health check endpoint
app.get("/health", (req, res) => {
  res.json({ status: "Server is running", timestamp: new Date() });
});

// API Routes
app.use("/api/auth", authRoutes);
app.use("/api/trips", tripRoutes);
app.use("/api/drivers", driverRoutes);
app.use("/api/ratings", ratingRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/payments", paymentRoutes);

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({
    message: err.message || "Internal Server Error"
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ message: "Route not found" });
});

// Setup Socket.io
setupSocket(io);

const ensureDefaultAdmin = async () => {
  try {
    const adminEmail = "admin@rideflow.com";
    const existingAdmin = await User.findOne({ email: adminEmail.toLowerCase() });

    if (!existingAdmin) {
      await User.create({
        fullName: "Admin User",
        email: adminEmail,
        phone: "+237999999999",
        password: "admin123",
        role: "admin",
        isVerified: true
      });

      console.log("✅ Default admin created: admin@rideflow.com / admin123");
    }
  } catch (error) {
    console.error("Failed to ensure default admin exists:", error.message);
  }
};

// Connect to MongoDB before accepting API requests.
const startServer = async () => {
  try {
    await connectDatabase();
    await ensureDefaultAdmin();

    const PORT = env.PORT;
    server.listen(PORT, () => {
      console.log("=================================");
      console.log(`Server running on port ${PORT}`);
      console.log(`Environment: ${env.NODE_ENV}`);
      console.log(`Client URL: ${env.CLIENT_URL}`);
      console.log("=================================");
    });
  } catch (error) {
    console.error("Server startup aborted because MongoDB is unavailable:");
    console.error(error.message);
    process.exitCode = 1;
  }
};

startServer();