const express = require("express");
const cors = require("cors");
const {
  connectToDatabase,
  getSafeConnectionErrorDetails,
} = require("./services/database");
const authRoutes = require("./routes/authRoutes");
const studentRoutes = require("./routes/studentRoutes");
const teacherRoutes = require("./routes/teacherRoutes");
const attendanceRoutes = require("./routes/attendanceRoutes");
const timetableRoutes = require("./routes/timetableRoutes");
const admissionRoutes = require("./routes/admissionRoutes");
const assignmentRoutes = require("./routes/assignmentRoutes");
const feeRoutes = require("./routes/feeRoutes");
const courseMaterialRoutes = require("./routes/courseMaterialRoutes");

const parseFrontendOrigins = () =>
  (process.env.FRONTEND_ORIGIN || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean)
    .map((origin) => {
      let parsedOrigin;
      try {
        parsedOrigin = new URL(origin);
      } catch {
        throw new Error("FRONTEND_ORIGIN must contain valid web origins.");
      }

      if (
        !["http:", "https:"].includes(parsedOrigin.protocol) ||
        parsedOrigin.username ||
        parsedOrigin.password ||
        (process.env.NODE_ENV === "production" &&
          parsedOrigin.protocol !== "https:")
      ) {
        throw new Error("FRONTEND_ORIGIN must use HTTPS in production.");
      }

      return parsedOrigin.origin;
    });

const validateEnvironment = () => {
  const missing = [];
  const mongoUri = process.env.MONGO_URI?.trim();
  const jwtSecret = process.env.JWT_SECRET;
  const isProduction = process.env.NODE_ENV === "production";

  if (!mongoUri || !/^mongodb(?:\+srv)?:\/\//.test(mongoUri)) {
    missing.push("MONGO_URI");
  }
  if (!jwtSecret || jwtSecret.length < 32) {
    missing.push("JWT_SECRET (at least 32 characters)");
  }

  const frontendOrigins = parseFrontendOrigins();
  if (isProduction) {
    if (frontendOrigins.length === 0) missing.push("FRONTEND_ORIGIN");
    for (const name of ["EMAIL_USER", "EMAIL_PASS", "LOGIN_URL"]) {
      if (!process.env[name]?.trim()) missing.push(name);
    }

    if (process.env.LOGIN_URL) {
      let loginUrl;
      try {
        loginUrl = new URL(process.env.LOGIN_URL);
      } catch {
        missing.push("LOGIN_URL (valid HTTPS URL)");
      }
      if (loginUrl && (loginUrl.protocol !== "https:" || !frontendOrigins.includes(loginUrl.origin))) {
        missing.push("LOGIN_URL (HTTPS URL matching FRONTEND_ORIGIN)");
      }
    }
  }

  if (missing.length > 0) {
    throw new Error(`Missing or invalid server environment variables: ${missing.join(", ")}`);
  }

  const allowedOrigins = new Set(frontendOrigins);
  if (!isProduction) {
    [
      "http://localhost:5173",
      "http://127.0.0.1:5173",
      "http://localhost:4173",
      "http://127.0.0.1:4173",
    ].forEach((origin) => allowedOrigins.add(origin));
  }

  return { allowedOrigins };
};

const { allowedOrigins } = validateEnvironment();
const app = express();

app.use(
  cors({
    origin(origin, callback) {
      callback(null, !origin || allowedOrigins.has(origin));
    },
  })
);
app.use(express.json());

app.use(async (req, res, next) => {
  try {
    await connectToDatabase();
    next();
  } catch (error) {
    console.error(
      "MongoDB request connection failed:",
      getSafeConnectionErrorDetails(error)
    );
    res.status(503).json({
      success: false,
      message: "Database service is unavailable.",
    });
  }
});

app.use("/api/auth", authRoutes);
app.use("/api/students", studentRoutes);
app.use("/api/teachers", teacherRoutes);
app.use("/api/attendance", attendanceRoutes);
app.use("/api/timetable", timetableRoutes);
app.use("/api/admissions", admissionRoutes);
app.use("/api/assignments", assignmentRoutes);
app.use("/api/fees", feeRoutes);
app.use("/api/course-materials", courseMaterialRoutes);

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "MELCA Academy Backend is Running!",
  });
});

app.get("/healthz", (req, res) => {
  res.json({ success: true, status: "ok" });
});

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "API route not found.",
  });
});

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);

  if (error.type === "entity.parse.failed") {
    return res.status(400).json({
      success: false,
      message: "Request body must contain valid JSON.",
    });
  }
  if (error.type === "entity.too.large") {
    return res.status(413).json({
      success: false,
      message: "Request body is too large.",
    });
  }

  console.error(
    "Unhandled Express error:",
    error.name || "Error",
    error.code || "no code"
  );
  return res.status(500).json({
    success: false,
    message: "Internal server error.",
  });
});

module.exports = app;
