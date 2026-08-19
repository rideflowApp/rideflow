import jwt from "jsonwebtoken";
import env from "../config/env.js";

export const protect = (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];

    if (!token) {
      return res.status(401).json({ message: "No token provided" });
    }

    const decoded = jwt.verify(token, env.JWT_SECRET);
    req.userId = decoded.userId;
    next();
  } catch (error) {
    res.status(401).json({ message: "Invalid or expired token" });
  }
};

export const authorize = (...roles) => {
  return async (req, res, next) => {
    try {
      const User = (await import("../models/User.js")).default;
      const user = await User.findById(req.userId);

      if (!user || !roles.includes(user.role)) {
        return res.status(403).json({ message: "Not authorized" });
      }

      req.user = user;
      next();
    } catch (error) {
      res.status(403).json({ message: "Authorization failed" });
    }
  };
};
