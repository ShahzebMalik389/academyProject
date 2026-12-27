
const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");
const User = require("../models/User");
const Student = require("../models/Student");
const Teacher = require("../models/Teacher");
const jwt = require("jsonwebtoken");
const { protect, authorize } = require("../middleware/authMiddleware");
const { createTeacherAndAccount } = require("../services/teacherAccountService");

const isValidStudentPassword = (password) =>
  typeof password === "string" &&
  Array.from(password).length >= 12 &&
  Buffer.byteLength(password, "utf8") <= 72;

const isValidTemporaryPassword = (password) =>
  typeof password === "string" &&
  Array.from(password).length >= 12 &&
  Buffer.byteLength(password, "utf8") <= 72;

// First Admin Registration
router.post("/setup-admin", async (req, res) => {
  try {
    const { name, email, password, setupKey } = req.body;

    if (!name || !email || !password || !setupKey) {
      return res.status(400).json({
        success: false,
        message: "All fields are required",
      });
    }

    if (setupKey !== process.env.ADMIN_SETUP_KEY) {
      return res.status(401).json({
        success: false,
        message: "Invalid setup key",
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters",
      });
    }

    const existingAdmin = await User.findOne({ role: "admin" });

    if (existingAdmin) {
      return res.status(403).json({
        success: false,
        message: "Admin account already exists",
      });
    }

    const admin = await User.create({
      name,
      email,
      password,
      role: "admin",
    });

    res.status(201).json({
      success: true,
      message: "Admin registered successfully",
      admin: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// Login (Admin, Teacher, Student, Accountant)
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body || {};

    if (
      typeof email !== "string" ||
      !email.trim() ||
      typeof password !== "string" ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
      console.error("JWT_SECRET is missing or shorter than 32 characters.");
      return res.status(500).json({
        success: false,
        message: "Authentication requires a server JWT_SECRET of at least 32 characters.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({
      email: normalizedEmail,
      isActive: true,
    }).select("+password");

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    if (user.role === "student") {
      const student = await Student.findOne({
        email: normalizedEmail,
        status: "active",
      }).select("_id");

      if (!student) {
        return res.status(403).json({
          success: false,
          message: "No active student record is linked to this account.",
        });
      }
    }

    if (user.role === "teacher") {
      const teacher = await Teacher.findOne({
        status: "active",
        email: normalizedEmail,
        $or: [{ user: user._id }, { user: null }],
      }).select("_id");

      if (!teacher) {
        return res.status(403).json({
          success: false,
          message: "No active teacher record is linked to this account.",
        });
      }
    }

    const expiresIn = process.env.JWT_EXPIRES_IN || "1d";
    const token = jwt.sign(
      {
        id: user._id,
        role: user.role,
      },
      process.env.JWT_SECRET,
      { expiresIn, algorithm: "HS256" }
    );
    const decodedToken = jwt.decode(token);

    res.json({
      success: true,
      message: "Login successful",
      token,
      expiresAt: decodedToken.exp * 1000,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        mustChangePassword: user.mustChangePassword === true,
      },
    });
  } catch (error) {
    console.error("Login failed:", error.message);
    res.status(500).json({
      success: false,
      message: "Unable to complete login.",
    });
  }
});

// Return the current authenticated account without exposing credentials.
router.get("/me", protect, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select(
      "name email role isActive mustChangePassword"
    );

    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,
        message: "User not found or account inactive.",
      });
    }

    res.json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        mustChangePassword: user.mustChangePassword === true,
      },
    });
  } catch (error) {
    console.error("Authentication session lookup failed:", error.message);
    res.status(500).json({
      success: false,
      message: "Unable to validate authentication session.",
    });
  }
});

router.post(
  "/change-password",
  protect,
  authorize("student"),
  async (req, res) => {
    try {
      const { currentPassword, newPassword } = req.body || {};
      if (typeof currentPassword !== "string" || !currentPassword) {
        return res.status(400).json({
          success: false,
          message: "Enter your current temporary password.",
        });
      }
      if (!isValidStudentPassword(newPassword)) {
        return res.status(400).json({
          success: false,
          message: "Your new password must be at least 12 characters and no more than 72 bytes.",
        });
      }
      if (currentPassword === newPassword) {
        return res.status(400).json({
          success: false,
          message: "Choose a new password different from your temporary password.",
        });
      }

      const user = await User.findById(req.user.id).select("+password");
      if (!user || !user.isActive || user.role !== "student") {
        return res.status(401).json({
          success: false,
          message: "Student account not found or inactive.",
        });
      }
      if (!(await user.comparePassword(currentPassword))) {
        return res.status(400).json({
          success: false,
          message: "The current password is incorrect.",
        });
      }

      user.password = newPassword;
      user.mustChangePassword = false;
      await user.save();

      return res.json({
        success: true,
        message: "Password updated successfully. You can now access the Student Portal.",
      });
    } catch (error) {
      console.error("Student password change failed:", error.name, error.code || "no code");
      return res.status(500).json({
        success: false,
        message: "Unable to update the student password.",
      });
    }
  }
);

// Register Teacher (Admin Only)
router.post(
  "/register-teacher",
  protect,
  authorize("admin"),
  async (req, res) => {
    try {
      const teacher = await createTeacherAndAccount(req.body || {});

      return res.status(201).json({
        success: true,
        message: "Teacher profile and login account created successfully.",
        teacher: {
          id: String(teacher._id),
          name: teacher.name,
          email: teacher.email,
          role: "teacher",
        },
      });
    } catch (error) {
      const status = error.status || (error.code === 11000 ? 409 : 500);
      if (status === 500) {
        console.error("Teacher account registration failed:", error.name, error.code || "no code");
      }
      return res.status(status).json({
        success: false,
        message:
          status === 500
            ? "Unable to register the teacher account."
            : error.message,
      });
    }
  }
);
// Register Student (Admin Only)
router.post(
  "/register-student",
  protect,
  authorize("admin"),
  async (req, res) => {
    try {
      const { studentId, initialPassword } = req.body || {};

      if (!mongoose.isObjectIdOrHexString(studentId)) {
        return res.status(400).json({
          success: false,
          message: "A valid student ID is required.",
        });
      }

      if (!isValidTemporaryPassword(initialPassword)) {
        return res.status(400).json({
          success: false,
          message: "A secure temporary password could not be accepted.",
        });
      }

      const studentRecord = await Student.findById(studentId);
      if (!studentRecord) {
        return res.status(404).json({
          success: false,
          message: "Student record not found",
        });
      }

      const normalizedEmail = (studentRecord.email || "").trim().toLowerCase();
      if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
        return res.status(400).json({
          success: false,
          message: "The student must have a valid email before an account can be created.",
        });
      }

      const linkedStudentCount = await Student.countDocuments({
        email: normalizedEmail,
      });
      if (linkedStudentCount !== 1) {
        return res.status(409).json({
          success: false,
          message: "This email does not uniquely identify one student record.",
        });
      }

      const existingUser = await User.findOne({ email: normalizedEmail }).select("_id");
      const teacherRecord = await Teacher.findOne({ email: normalizedEmail }).select("_id");
      if (existingUser || teacherRecord) {
        return res.status(409).json({
          success: false,
          message: "A user account already exists for this student email.",
        });
      }

      await User.create({
        name: studentRecord.name,
        email: normalizedEmail,
        password: initialPassword,
        role: "student",
        isActive: studentRecord.status === "active",
      });

      return res.status(201).json({
        success: true,
        message: "Student login account created. Share the temporary password securely.",
      });
    } catch (error) {
      const status = error.code === 11000 ? 409 : 500;
      if (status === 500) {
        console.error("Student account creation failed:", error.name, error.code || "no code");
      }
      return res.status(status).json({
        success: false,
        message:
          status === 409
            ? "A user account already exists for this student email."
            : "Unable to create the student account.",
      });
    }
  }
);

// Reset an existing student's password (Admin Only)
router.post(
  "/reset-student-password",
  protect,
  authorize("admin"),
  async (req, res) => {
    try {
      const { studentId, newPassword } = req.body || {};
      if (!mongoose.isObjectIdOrHexString(studentId)) {
        return res.status(400).json({
          success: false,
          message: "A valid student ID is required.",
        });
      }

      if (!isValidTemporaryPassword(newPassword)) {
        return res.status(400).json({
          success: false,
          message: "A secure temporary password could not be accepted.",
        });
      }

      const studentRecord = await Student.findById(studentId).select("email");
      if (!studentRecord) {
        return res.status(404).json({
          success: false,
          message: "Student record not found.",
        });
      }

      const email = (studentRecord.email || "").trim().toLowerCase();
      if (!email || (await Student.countDocuments({ email })) !== 1) {
        return res.status(409).json({
          success: false,
          message: "This email does not uniquely identify one student record.",
        });
      }

      const user = await User.findOne({ email, role: "student" });
      if (!user) {
        return res.status(404).json({
          success: false,
          message: "No student login account is linked to this record.",
        });
      }

      user.password = newPassword;
      await user.save();

      return res.json({
        success: true,
        message: "Student password reset successfully.",
      });
    } catch (error) {
      console.error("Student password reset failed:", error.name, error.code || "no code");
      return res.status(500).json({
        success: false,
        message: "Unable to reset the student password.",
      });
    }
  }
);

// Protected Admin Profile
router.get(
  "/admin-profile",
  protect,
  authorize("admin"),
  async (req, res) => {
    res.json({
      success: true,
      message: "Welcome to MELCA Admin Dashboard!",
      user: req.user,
    });
  }
);

module.exports = router;
