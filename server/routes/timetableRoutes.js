const express = require("express");
const mongoose = require("mongoose");

const Timetable = require("../models/Timetable");
const Student = require("../models/Student");
const User = require("../models/User");
const { protect, authorize } = require("../middleware/authMiddleware");
const { getTeacherCourseNames } = require("../services/teacherAccessService");

const router = express.Router();
const days = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];
const manager = authorize("admin", "teacher");

const normalize = (value) => value.trim().toLowerCase();

const isValidTime = (value) => {
  if (typeof value !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) {
    return false;
  }
  return true;
};

const getCourseNames = async () => {
  const courses = await Student.distinct("course");
  return [...new Set(courses.filter((course) => typeof course === "string" && course.trim()))]
    .map((course) => course.trim())
    .sort((left, right) => left.localeCompare(right));
};

const validateSchedule = async (body, existing = null) => {
  const course = typeof body.course === "string" ? body.course.trim() : "";
  const subject = typeof body.subject === "string" ? body.subject.trim() : "";
  const teacher =
    typeof body.teacher === "string" ? body.teacher.trim() : "";
  const day = typeof body.day === "string" ? body.day.trim() : "";
  const startTime = body.startTime;
  const endTime = body.endTime;
  const room = typeof body.room === "string" ? body.room.trim() : "";
  const isActive =
    body.isActive === undefined ? existing?.isActive ?? true : body.isActive;

  if (!course || !subject || !teacher || !day || !startTime || !endTime || !room) {
    return { error: "Course, subject, teacher, day, times, and room are required." };
  }
  if (course.length > 120 || subject.length > 120 || room.length > 100) {
    return { error: "Course, subject, or room exceeds the allowed length." };
  }
  if (!days.includes(day)) {
    return { error: "Select a valid day of the week." };
  }
  if (!isValidTime(startTime) || !isValidTime(endTime) || endTime <= startTime) {
    return { error: "End time must be later than start time in 24-hour HH:mm format." };
  }
  if (typeof isActive !== "boolean") {
    return { error: "Active status must be true or false." };
  }
  if (!mongoose.isObjectIdOrHexString(teacher)) {
    return { error: "Select a valid teacher account." };
  }

  const [courses, teacherAccount] = await Promise.all([
    getCourseNames(),
    User.findOne({ _id: teacher, role: "teacher", isActive: true }).select(
      "_id name email"
    ),
  ]);
  const canonicalCourse = courses.find(
    (knownCourse) => normalize(knownCourse) === normalize(course)
  );
  if (!canonicalCourse) {
    return {
      error: "Select a course that exists in the student enrollment records.",
    };
  }
  if (!teacherAccount) {
    return { error: "Select an active teacher account." };
  }

  return {
    values: {
      course: canonicalCourse,
      subject,
      teacher: teacherAccount._id,
      day,
      startTime,
      endTime,
      room,
      isActive,
    },
  };
};

const findConflict = async (values, excludedId) => {
  if (!values.isActive) return null;

  const filter = {
    day: values.day,
    isActive: true,
    startTime: { $lt: values.endTime },
    endTime: { $gt: values.startTime },
  };
  if (excludedId) filter._id = { $ne: excludedId };

  const overlappingEntries = await Timetable.find(filter)
    .populate("teacher", "name")
    .lean();

  for (const entry of overlappingEntries) {
    if (normalize(entry.course) === normalize(values.course)) {
      return {
        type: "course",
        message: `Course "${values.course}" already has a class from ${entry.startTime} to ${entry.endTime} on ${values.day}.`,
      };
    }

    const assignedTeacherId =
      entry.teacher && typeof entry.teacher === "object"
        ? String(entry.teacher._id)
        : String(entry.teacher);
    if (assignedTeacherId === String(values.teacher)) {
      const teacherName =
        entry.teacher && typeof entry.teacher === "object"
          ? entry.teacher.name
          : "This teacher";
      return {
        type: "teacher",
        message: `${teacherName} is already assigned from ${entry.startTime} to ${entry.endTime} on ${values.day}.`,
      };
    }

    if (entry.room && normalize(entry.room) === normalize(values.room)) {
      return {
        type: "room",
        message: `Room "${values.room}" is already booked from ${entry.startTime} to ${entry.endTime} on ${values.day}.`,
      };
    }
  }

  return null;
};

// Options are sourced from enrolled student courses and real teacher login accounts.
router.get("/options", protect, manager, async (req, res) => {
  try {
    const [allCourses, totalTeachers, teachers] = await Promise.all([
      getCourseNames(),
      User.countDocuments({ role: "teacher", isActive: true }),
      User.find(
        req.user.role === "admin"
          ? { role: "teacher", isActive: true }
          : { _id: req.user.id, role: "teacher", isActive: true }
      )
        .select("name email")
        .sort({ name: 1 })
        .lean(),
    ]);
    const teacherCourses =
      req.user.role === "teacher"
        ? await getTeacherCourseNames(req.user.id, req.user.email)
        : null;
    const courses =
      teacherCourses === null
        ? allCourses
        : allCourses.filter((course) => teacherCourses.includes(course));

    return res.json({
      success: true,
      courses,
      teachers,
      totalTeachers: req.user.role === "admin" ? totalTeachers : teachers.length,
    });
  } catch (error) {
    console.error("Timetable options failed:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to load timetable course and teacher options.",
    });
  }
});

// Students can see only the timetable for their authenticated enrollment course.
router.get("/me", protect, authorize("student"), async (req, res) => {
  try {
    const studentFilter = {
      email: req.user.email.trim().toLowerCase(),
      status: "active",
    };
    const [student, linkedStudents] = await Promise.all([
      Student.findOne(studentFilter).select("course").lean(),
      Student.countDocuments(studentFilter),
    ]);

    if (linkedStudents === 0 || !student) {
      return res.status(404).json({
        success: false,
        message: "No active student record is linked to this account.",
      });
    }
    if (linkedStudents !== 1) {
      return res.status(409).json({
        success: false,
        message: "This account is linked to multiple active student records.",
      });
    }

    const timetables = await Timetable.find({
      course: student.course,
      isActive: true,
    })
      .populate("teacher", "name email")
      .sort({ day: 1, startTime: 1 })
      .lean();

    return res.json({
      success: true,
      course: student.course,
      timetables,
    });
  } catch (error) {
    console.error("Student timetable lookup failed:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to load your course timetable.",
    });
  }
});

// Admins see every entry; Teachers are scoped to their JWT-authenticated account.
router.get("/", protect, manager, async (req, res) => {
  try {
    const filter = req.user.role === "teacher" ? { teacher: req.user.id } : {};
    const timetables = await Timetable.find(filter)
      .populate("teacher", "name email")
      .sort({ day: 1, startTime: 1 })
      .lean();

    return res.status(200).json({
      success: true,
      totalRecords: timetables.length,
      timetables,
    });
  } catch (error) {
    console.error("Timetable list failed:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to load timetable entries.",
    });
  }
});

// Timetable management is Admin-only.
router.post("/", protect, authorize("admin"), async (req, res) => {
  try {
    const validation = await validateSchedule(req.body || {});
    if (validation.error) {
      return res.status(400).json({ success: false, message: validation.error });
    }

    const conflict = await findConflict(validation.values);
    if (conflict) {
      return res.status(409).json({
        success: false,
        conflictType: conflict.type,
        message: conflict.message,
      });
    }

    const timetable = await Timetable.create(validation.values);
    await timetable.populate("teacher", "name email");
    return res.status(201).json({
      success: true,
      message: "Timetable entry created successfully.",
      timetable,
    });
  } catch (error) {
    const invalid = error.name === "ValidationError" || error.name === "CastError";
    if (!invalid) console.error("Timetable creation failed:", error.message);
    return res.status(invalid ? 400 : 500).json({
      success: false,
      message: invalid
        ? "Timetable details are invalid."
        : "Unable to create timetable entry.",
    });
  }
});

router.put("/:id", protect, authorize("admin"), async (req, res) => {
  try {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid timetable ID.",
      });
    }

    const timetable = await Timetable.findById(req.params.id);
    if (!timetable) {
      return res.status(404).json({
        success: false,
        message: "Timetable entry not found.",
      });
    }

    const validation = await validateSchedule(req.body || {}, timetable);
    if (validation.error) {
      return res.status(400).json({ success: false, message: validation.error });
    }
    const conflict = await findConflict(validation.values, timetable._id);
    if (conflict) {
      return res.status(409).json({
        success: false,
        conflictType: conflict.type,
        message: conflict.message,
      });
    }

    timetable.set(validation.values);
    await timetable.save();
    await timetable.populate("teacher", "name email");

    return res.json({
      success: true,
      message: "Timetable entry updated successfully.",
      timetable,
    });
  } catch (error) {
    const invalid = error.name === "ValidationError" || error.name === "CastError";
    if (!invalid) console.error("Timetable update failed:", error.message);
    return res.status(invalid ? 400 : 500).json({
      success: false,
      message: invalid
        ? "Timetable details are invalid."
        : "Unable to update timetable entry.",
    });
  }
});

router.delete("/:id", protect, authorize("admin"), async (req, res) => {
  try {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid timetable ID.",
      });
    }

    const timetable = await Timetable.findByIdAndDelete(req.params.id);
    if (!timetable) {
      return res.status(404).json({
        success: false,
        message: "Timetable entry not found.",
      });
    }

    return res.json({
      success: true,
      message: "Timetable entry deleted successfully.",
    });
  } catch (error) {
    console.error("Timetable deletion failed:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to delete timetable entry.",
    });
  }
});

module.exports = router;
