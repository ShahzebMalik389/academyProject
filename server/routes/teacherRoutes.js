const express = require("express");
const mongoose = require("mongoose");

const Teacher = require("../models/Teacher");
const Student = require("../models/Student");
const User = require("../models/User");
const Assignment = require("../models/Assignment");
const Timetable = require("../models/Timetable");
const { protect, authorize } = require("../middleware/authMiddleware");
const {
  createTeacherAndAccount,
  createTeacherLoginForProfile,
  isValidTemporaryPassword,
} = require("../services/teacherAccountService");
const {
  getTeacherCourseNames,
  getTeacherProfile,
} = require("../services/teacherAccessService");

const router = express.Router();
const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

const parseDate = (value) => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value
    ? null
    : date;
};

const statusError = (res, error, fallback) => {
  if (error.code === 11000) {
    if (error.keyPattern?.employeeId || error.keyValue?.employeeId) {
      return res.status(409).json({
        success: false,
        message: "Employee ID is already in use. Enter a different ID or leave it blank to generate one.",
      });
    }
    return res.status(409).json({
      success: false,
      message: "This email or teacher account is already registered.",
    });
  }
  if (error.status) {
    return res.status(error.status).json({
      success: false,
      message: error.message,
    });
  }
  const invalid = error.name === "ValidationError" || error.name === "CastError";
  if (!invalid) console.error(fallback, error.name, error.code || "no code");
  return res.status(invalid ? 400 : 500).json({
    success: false,
    message: invalid ? "Teacher details are invalid." : fallback,
  });
};

router.get("/me", protect, authorize("teacher"), async (req, res) => {
  try {
    const teacher = await getTeacherProfile(req.user.id, req.user.email);
    if (!teacher) {
      return res.status(404).json({
        success: false,
        message: "No active teacher profile is linked to this account.",
      });
    }

    const courses = await getTeacherCourseNames(req.user.id, req.user.email);
    const [students, timetableEntries, assignments] = await Promise.all([
      courses.length
        ? Student.find({ course: { $in: courses }, status: "active" })
            .select("name admissionNumber email course")
            .sort({ course: 1, name: 1 })
            .lean()
        : [],
      courses.length
        ? Timetable.find({ teacher: req.user.id, course: { $in: courses } })
            .select("course subject")
            .lean()
        : [],
      courses.length
        ? Assignment.find({ teacher: req.user.id, course: { $in: courses } })
            .select("course subject")
            .lean()
        : [],
    ]);
    const courseDetails = courses.map((name) => {
      const normalizedName = name.toLowerCase();
      const courseStudents = students.filter(
        (student) => student.course.toLowerCase() === normalizedName
      );
      const subjects = new Set();
      if (teacher.assignedCourse?.toLowerCase() === normalizedName) {
        subjects.add(teacher.subject);
      }
      timetableEntries
        .filter((entry) => entry.course.toLowerCase() === normalizedName)
        .forEach((entry) => subjects.add(entry.subject));
      assignments
        .filter((assignment) => assignment.course.toLowerCase() === normalizedName)
        .forEach((assignment) => subjects.add(assignment.subject));

      return {
        name,
        subjects: [...subjects].filter(Boolean),
        studentCount: courseStudents.length,
        students: courseStudents,
      };
    });

    return res.json({
      success: true,
      teacher,
      courses,
      courseDetails,
    });
  } catch (error) {
    console.error("Teacher profile lookup failed:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to load the teacher profile.",
    });
  }
});

router.post("/", protect, authorize("admin"), async (req, res) => {
  try {
    const teacher = await createTeacherAndAccount(req.body || {});
    return res.status(201).json({
      success: true,
      message: "Teacher profile and login account created successfully.",
      teacher,
    });
  } catch (error) {
    return statusError(res, error, "Unable to create the teacher account.");
  }
});

router.get("/", protect, authorize("admin"), async (_req, res) => {
  try {
    const teachers = await Teacher.find().sort({ createdAt: -1 }).lean();
    const userIds = teachers.map((teacher) => teacher.user).filter(Boolean);
    const emails = teachers.map((teacher) => teacher.email).filter(Boolean);
    const users =
      userIds.length || emails.length
        ? await User.find({
            role: "teacher",
            $or: [
              ...(userIds.length ? [{ _id: { $in: userIds } }] : []),
              ...(emails.length ? [{ email: { $in: emails } }] : []),
            ],
          })
            .select("email role isActive")
            .lean()
        : [];
    const usersById = new Map(users.map((user) => [String(user._id), user]));
    const usersByEmail = new Map(users.map((user) => [user.email.toLowerCase(), user]));

    const teachersWithAccountStatus = teachers.map((teacher) => {
      const account =
        usersById.get(String(teacher.user || "")) ||
        usersByEmail.get((teacher.email || "").toLowerCase());
      return {
        ...teacher,
        userId: account ? String(account._id) : undefined,
        hasTeacherAccount: Boolean(account),
        accountStatus: !account ? "none" : account.isActive ? "active" : "inactive",
      };
    });

    return res.json({
      success: true,
      totalTeachers: teachers.length,
      teachers: teachersWithAccountStatus,
    });
  } catch (error) {
    console.error("Teacher list failed:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to load teacher records.",
    });
  }
});

router.put("/:id", protect, authorize("admin"), async (req, res) => {
  let session;
  try {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid teacher ID.",
      });
    }

    const body = req.body || {};
    const updates = {};
    const stringFields = [
      "name",
      "email",
      "phone",
      "qualification",
      "subject",
      "assignedCourse",
      "address",
    ];
    for (const field of stringFields) {
      if (Object.prototype.hasOwnProperty.call(body, field)) {
        if (typeof body[field] !== "string") {
          return res.status(400).json({
            success: false,
            message: `${field} must be text.`,
          });
        }
        updates[field] = body[field].trim();
      }
    }
    if (Object.prototype.hasOwnProperty.call(updates, "email")) {
      updates.email = updates.email.toLowerCase();
      if (!isValidEmail(updates.email)) {
        return res.status(400).json({
          success: false,
          message: "Enter a valid teacher email address.",
        });
      }
    }
    if (Object.prototype.hasOwnProperty.call(body, "joiningDate")) {
      updates.joiningDate = parseDate(body.joiningDate);
      if (!updates.joiningDate) {
        return res.status(400).json({
          success: false,
          message: "Enter a valid joining date.",
        });
      }
    }
    if (Object.prototype.hasOwnProperty.call(body, "status")) {
      if (!["active", "inactive"].includes(body.status)) {
        return res.status(400).json({
          success: false,
          message: "Teacher status must be active or inactive.",
        });
      }
      updates.status = body.status;
    }
    const limits = {
      name: 120,
      email: 254,
      phone: 40,
      qualification: 160,
      subject: 160,
      assignedCourse: 120,
      address: 500,
    };
    for (const [field, maxLength] of Object.entries(limits)) {
      if (updates[field] !== undefined && updates[field].length > maxLength) {
        return res.status(400).json({
          success: false,
          message: `${field} exceeds the allowed length.`,
        });
      }
    }

    session = await mongoose.startSession();
    let updatedTeacher;
    await session.withTransaction(async () => {
      const teacher = await Teacher.findById(req.params.id).session(session);
      if (!teacher) {
        const error = new Error("Teacher not found.");
        error.status = 404;
        throw error;
      }

      if (updates.assignedCourse) {
        const courses = await Student.distinct("course").session(session);
        const canonicalCourse = courses.find(
          (course) =>
            typeof course === "string" &&
            course.trim().toLowerCase() === updates.assignedCourse.toLowerCase()
        );
        if (!canonicalCourse) {
          const error = new Error(
            "Assigned course must match a course in the student enrollment records."
          );
          error.status = 400;
          throw error;
        }
        updates.assignedCourse = canonicalCourse.trim();
      }

      const linkedUser = teacher.user
        ? await User.findOne({
            _id: teacher.user,
            role: "teacher",
          }).session(session)
        : await User.findOne({
            email: teacher.email.toLowerCase(),
            role: "teacher",
          }).session(session);
      const nextEmail = updates.email || teacher.email.toLowerCase();

      if (nextEmail !== teacher.email.toLowerCase()) {
        const duplicateTeacher = await Teacher.exists({
          email: nextEmail,
          _id: { $ne: teacher._id },
        }).session(session);
        const duplicateStudent = await Student.exists({ email: nextEmail }).session(session);
        const duplicateUser = await User.exists({
          email: nextEmail,
          ...(linkedUser ? { _id: { $ne: linkedUser._id } } : {}),
        }).session(session);
        if (duplicateTeacher || duplicateStudent || duplicateUser) {
          const error = new Error("This email is already used by another academy record.");
          error.status = 409;
          throw error;
        }
      }

      teacher.set(updates);
      if (linkedUser) {
        teacher.user = linkedUser._id;
        if (updates.name !== undefined) linkedUser.name = updates.name;
        if (updates.email !== undefined) linkedUser.email = updates.email;
        if (updates.status !== undefined) {
          linkedUser.isActive = updates.status === "active";
        }
        await linkedUser.save({ session });
      }
      updatedTeacher = await teacher.save({ session });
    });

    return res.json({
      success: true,
      message: "Teacher details updated successfully.",
      teacher: updatedTeacher,
    });
  } catch (error) {
    return statusError(res, error, "Unable to update teacher details.");
  } finally {
    if (session) await session.endSession();
  }
});

router.post(
  "/:id/create-account",
  protect,
  authorize("admin"),
  async (req, res) => {
    try {
      const body = req.body || {};
      const { teacher, alreadyLinked } = await createTeacherLoginForProfile(
        req.params.id,
        body.initialPassword
      );
      if (alreadyLinked) {
        return res.status(409).json({
          success: false,
          message: "An existing teacher login account was linked to this profile. No password was changed.",
        });
      }
      return res.status(201).json({
        success: true,
        message: "Teacher login account created successfully.",
        teacher: {
          _id: String(teacher._id),
          email: teacher.email,
        },
      });
    } catch (error) {
      return statusError(res, error, "Unable to create the teacher login account.");
    }
  }
);

router.post(
  "/:id/reset-password",
  protect,
  authorize("admin"),
  async (req, res) => {
    let session;
    try {
      if (!mongoose.isObjectIdOrHexString(req.params.id)) {
        return res.status(400).json({
          success: false,
          message: "Invalid teacher ID.",
        });
      }
      const { newPassword } = req.body || {};
      if (!isValidTemporaryPassword(newPassword)) {
        return res.status(400).json({
          success: false,
          message: "A secure temporary password could not be accepted.",
        });
      }

      session = await mongoose.startSession();
      let loginEmail = "";
      await session.withTransaction(async () => {
        const teacher = await Teacher.findById(req.params.id).session(session);
        if (!teacher) {
          const error = new Error("Teacher not found.");
          error.status = 404;
          throw error;
        }
        const user = teacher.user
          ? await User.findOne({
              _id: teacher.user,
              role: "teacher",
            }).session(session)
          : await User.findOne({
              email: teacher.email.toLowerCase(),
              role: "teacher",
            }).session(session);
        if (!user) {
          const error = new Error("No teacher login account is linked to this profile.");
          error.status = 404;
          throw error;
        }

        user.password = newPassword;
        await user.save({ session });
        if (!teacher.user) {
          teacher.user = user._id;
          await teacher.save({ session });
        }
        loginEmail = user.email;
      });

      return res.json({
        success: true,
        message: "Teacher password reset successfully.",
        email: loginEmail,
      });
    } catch (error) {
      return statusError(res, error, "Unable to reset teacher password.");
    } finally {
      if (session) await session.endSession();
    }
  }
);

// Preserve teacher and account records; DELETE is a deactivation alias.
router.delete("/:id", protect, authorize("admin"), async (req, res) => {
  let session;
  try {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid teacher ID.",
      });
    }

    session = await mongoose.startSession();
    await session.withTransaction(async () => {
      const teacher = await Teacher.findById(req.params.id).session(session);
      if (!teacher) {
        const error = new Error("Teacher not found.");
        error.status = 404;
        throw error;
      }
      teacher.status = "inactive";
      await teacher.save({ session });
      const user = teacher.user
        ? await User.findOne({ _id: teacher.user, role: "teacher" }).session(session)
        : await User.findOne({ email: teacher.email.toLowerCase(), role: "teacher" }).session(session);
      if (user) {
        user.isActive = false;
        await user.save({ session });
      }
    });

    return res.json({
      success: true,
      message: "Teacher deactivated. Profile and account records were preserved.",
    });
  } catch (error) {
    return statusError(res, error, "Unable to deactivate teacher.");
  } finally {
    if (session) await session.endSession();
  }
});

module.exports = router;
