
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const User = require("../models/User");

// Verify JWT Token
const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Access denied. Please login first.",
      });
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Access denied. Please login first.",
      });
    }

    if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
      console.error("JWT_SECRET is missing or shorter than 32 characters.");
      return res.status(500).json({
        success: false,
        message: "Authentication requires a server JWT_SECRET of at least 32 characters.",
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ["HS256"],
    });

    if (
      !decoded ||
      typeof decoded !== "object" ||
      typeof decoded.id !== "string" ||
      !mongoose.isObjectIdOrHexString(decoded.id)
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid authentication token.",
      });
    }

    const user = await User.findById(decoded.id);

    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,
        message: "User not found or account inactive.",
      });
    }

    req.user = {
      id: String(user._id),
      role: user.role,
      email: user.email,
      mustChangePassword: user.mustChangePassword === true,
    };

    const authRoutePath = req.baseUrl === "/api/auth" ? req.path : "";
    const allowedDuringPasswordChange = ["/me", "/change-password"].includes(
      authRoutePath
    );
    if (user.mustChangePassword && !allowedDuringPasswordChange) {
      return res.status(403).json({
        success: false,
        code: "PASSWORD_CHANGE_REQUIRED",
        message: "Change your temporary password before accessing the portal.",
      });
    }

    return next();
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return res.status(401).json({
        success: false,
        message: "Session expired. Please login again.",
      });
    }

    if (error.name === "JsonWebTokenError") {
      return res.status(401).json({
        success: false,
        message: "Invalid authentication token.",
      });
    }

    console.error("Authentication middleware failed:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to validate authentication.",
    });
  }
};

// Check User Role
const authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      message: "You are not authorized to access this resource."
    });
  }

  next();
};

module.exports = { protect, authorize };
