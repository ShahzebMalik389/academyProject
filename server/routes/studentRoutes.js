
const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");

const Student = require("../models/Student");
const Teacher = require("../models/Teacher");
const User = require("../models/User");
const { protect, authorize } = require("../middleware/authMiddleware");
const { enrollStudentWithAccount } = require("../services/studentEnrollmentService");

const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
const isValidInitialPassword = (password) =>
  typeof password === "string" &&
  Array.from(password).length >= 12 &&
  Buffer.byteLength(password, "utf8") <= 72;

// Current student's own profile
router.get(
  "/me",
  protect,
  authorize("student"),
  async (req, res) => {
    try {
      const student = await Student.findOne({
        email: req.user.email,
        status: "active",
      }).select(
        "admissionNumber name email phone guardianName guardianPhone course admissionDate status"
      );

      if (!student) {
        return res.status(404).json({
          success: false,
          message: "No active student record is linked to this account.",
        });
      }

      res.json({ success: true, student });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: "Unable to load student profile.",
      });
    }
  }
);

// Add New Student
router.post(
  "/",
  protect,
  authorize("admin"),
  async (req, res) => {
    let session;
    try {
      const body = req.body || {};
      const email =
        typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
      const status = body.status === undefined ? "active" : body.status;
      const requiredFields = [
        "admissionNumber",
        "name",
        "phone",
        "guardianName",
        "guardianPhone",
        "course",
      ];

      if (
        requiredFields.some(
          (field) => typeof body[field] !== "string" || !body[field].trim()
        ) ||
        !email ||
        !isValidEmail(email)
      ) {
        return res.status(400).json({
          success: false,
          message: "Student details and a valid email are required.",
        });
      }
      if (!["active", "inactive", "graduated"].includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Student status must be active, inactive, or graduated.",
        });
      }

      if (!isValidInitialPassword(body.initialPassword)) {
        return res.status(400).json({
          success: false,
          message: "A secure temporary password could not be accepted.",
        });
      }

      const studentData = {
        admissionNumber: body.admissionNumber.trim(),
        name: body.name.trim(),
        email,
        phone: body.phone.trim(),
        guardianName: body.guardianName.trim(),
        guardianPhone: body.guardianPhone.trim(),
        course: body.course.trim(),
        status,
        ...(body.admissionDate ? { admissionDate: body.admissionDate } : {}),
      };

      session = await mongoose.startSession();
      let student;
      await session.withTransaction(async () => {
        student = await enrollStudentWithAccount(
          studentData,
          body.initialPassword,
          session
        );
      });

      res.status(201).json({
        success: true,
        message: "Student registered and login account created.",
        student,
      });
    } catch (error) {
      const status =
        error.status === 409 || error.code === 11000
          ? 409
          : error.name === "ValidationError" || error.name === "CastError"
          ? 400
          : 500;
      if (status === 500) {
        console.error("Student and account creation failed:", error.name, error.code || "no code");
      }
      res.status(status).json({
        success: false,
        message:
          status === 409
            ? "A duplicate student record or account already exists."
            : status === 400
            ? "Student details are invalid."
            : "Unable to create the student and login account.",
      });
    } finally {
      if (session) await session.endSession();
    }
  }
);

// Get All Students
router.get(
  "/",
  protect,
  authorize("admin"),
  async (req, res) => {
    try {
      const students = await Student.find().sort({ createdAt: -1 }).lean();
      const emails = [
        ...new Set(
          students
            .map((student) => student.email && student.email.trim().toLowerCase())
            .filter(Boolean)
        ),
      ];
      const users = emails.length
        ? await User.find({ email: { $in: emails } })
            .select("email role isActive")
            .lean()
        : [];
      const accountEmails = new Set(users.map((user) => user.email));
      const studentUsersByEmail = new Map(
        users
          .filter((user) => user.role === "student")
          .map((user) => [user.email.toLowerCase(), user])
      );
      const studentsWithAccountStatus = students.map((student) => {
        const email = (student.email || "").trim().toLowerCase();
        const account = studentUsersByEmail.get(email);
        const accountActive = Boolean(account && account.isActive && student.status === "active");
        return {
          ...student,
          hasUserAccount: accountEmails.has(email),
          hasStudentAccount: Boolean(account),
          accountStatus: !account ? "none" : accountActive ? "active" : "inactive",
        };
      });

      res.json({
        success: true,
        totalStudents: students.length,
        students: studentsWithAccountStatus,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }
);

// Update Student
router.put(
  "/:id",
  protect,
  authorize("admin"),
  async (req, res) => {
    let session;
    try {
      if (!mongoose.isObjectIdOrHexString(req.params.id)) {
        return res.status(400).json({
          success: false,
          message: "Invalid student ID.",
        });
      }

      const body = req.body || {};
      const updates = {};
      const editableFields = [
        "admissionNumber",
        "name",
        "phone",
        "guardianName",
        "guardianPhone",
        "course",
        "admissionDate",
        "status",
      ];
      for (const field of editableFields) {
        if (Object.prototype.hasOwnProperty.call(body, field)) {
          if (typeof body[field] !== "string" || !body[field].trim()) {
            return res.status(400).json({
              success: false,
              message: `${field} is required.`,
            });
          }
          updates[field] = body[field];
        }
      }
      if (Object.prototype.hasOwnProperty.call(body, "email")) {
        if (typeof body.email !== "string") {
          return res.status(400).json({
            success: false,
            message: "Student email must be text.",
          });
        }

        const email = body.email.trim().toLowerCase();
        if (!isValidEmail(email)) {
          return res.status(400).json({
            success: false,
            message: "Enter a valid student email.",
          });
        }
        updates.email = email;
      }

      if (updates.status && !["active", "inactive", "graduated"].includes(updates.status)) {
        return res.status(400).json({
          success: false,
          message: "Student status must be active, inactive, or graduated.",
        });
      }
      if (updates.admissionDate) {
        const admissionDate = new Date(updates.admissionDate);
        if (Number.isNaN(admissionDate.getTime())) {
          return res.status(400).json({
            success: false,
            message: "Enter a valid admission date.",
          });
        }
        updates.admissionDate = admissionDate;
      }

      session = await mongoose.startSession();
      let student;
      await session.withTransaction(async () => {
        const currentStudent = await Student.findById(req.params.id).session(session);
        if (!currentStudent) {
          const error = new Error("Student not found.");
          error.status = 404;
          throw error;
        }

        const currentEmail = (currentStudent.email || "").trim().toLowerCase();
        const email = updates.email || currentEmail;
        const linkedUser = currentEmail
          ? await User.findOne({ email: currentEmail, role: "student" }).session(session)
          : null;

        if (updates.admissionNumber && updates.admissionNumber !== currentStudent.admissionNumber) {
          const duplicateAdmission = await Student.exists({
            admissionNumber: updates.admissionNumber.trim(),
            _id: { $ne: currentStudent._id },
          }).session(session);
          if (duplicateAdmission) {
            const error = new Error("This admission number is already assigned.");
            error.status = 409;
            throw error;
          }
          updates.admissionNumber = updates.admissionNumber.trim();
        }

        if (email !== currentEmail) {
          const duplicateStudent = await Student.exists({
            email,
            _id: { $ne: currentStudent._id },
          }).session(session);
          const duplicateTeacher = await Teacher.exists({ email }).session(session);
          const duplicateUser = await User.exists({
            email,
            ...(linkedUser ? { _id: { $ne: linkedUser._id } } : {}),
          }).session(session);
          if (duplicateStudent || duplicateTeacher || duplicateUser) {
            const error = new Error("This email is already used by another academy record.");
            error.status = 409;
            throw error;
          }
        }

        currentStudent.set(updates);
        if (linkedUser) {
          if (updates.name !== undefined) linkedUser.name = updates.name.trim();
          if (email !== currentEmail) linkedUser.email = email;
          if (updates.status !== undefined) {
            linkedUser.isActive = updates.status === "active";
          }
          await linkedUser.save({ session });
        }
        student = await currentStudent.save({ session });
      });

      return res.json({
        success: true,
        message: "Student details updated successfully.",
        student,
      });
    } catch (error) {
      const status =
        error.status || (error.code === 11000 ? 409 : error.name === "ValidationError" || error.name === "CastError" ? 400 : 500);
      if (status === 500) {
        console.error("Student update failed:", error.name, error.code || "no code");
      }
      return res.status(status).json({
        success: false,
        message:
          status === 500
            ? "Unable to update student details."
            : error.message,
      });
    } finally {
      if (session) await session.endSession();
    }
  }
);

// Delete Student
router.delete(
  "/:id",
  protect,
  authorize("admin"),
  async (req, res) => {
    let session;
    try {
      if (!mongoose.isObjectIdOrHexString(req.params.id)) {
        return res.status(400).json({
          success: false,
          message: "Invalid student ID.",
        });
      }

      session = await mongoose.startSession();
      await session.withTransaction(async () => {
        const student = await Student.findById(req.params.id).session(session);
        if (!student) {
          const error = new Error("Student not found.");
          error.status = 404;
          throw error;
        }
        student.status = "inactive";
        await student.save({ session });

        const user = await User.findOne({
          email: (student.email || "").trim().toLowerCase(),
          role: "student",
        }).session(session);
        if (user) {
          user.isActive = false;
          await user.save({ session });
        }
      });

      return res.json({
        success: true,
        message: "Student deactivated. Student and account records were preserved.",
      });
    } catch (error) {
      const status = error.status || (error.code === 11000 ? 409 : 500);
      if (status === 500) {
        console.error("Student deactivation failed:", error.name, error.code || "no code");
      }
      return res.status(status).json({
        success: false,
        message: status === 500 ? "Unable to deactivate student." : error.message,
      });
    } finally {
      if (session) await session.endSession();
    }
  }
);



module.exports = router;
