const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");

const Attendance = require("../models/Attendance");
const Student = require("../models/Student");
const { protect, authorize } = require("../middleware/authMiddleware");
const { getTeacherCourseNames } = require("../services/teacherAccessService");

const validStatuses = ["present", "absent", "late", "leave"];
const authorizeAttendanceManager = authorize("admin", "teacher");

const parseDate = (value) => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }

  const start = new Date(`${value}T00:00:00.000Z`);
  if (
    Number.isNaN(start.getTime()) ||
    start.toISOString().slice(0, 10) !== value
  ) {
    return null;
  }

  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 1);
  return { start, end };
};

const isValidRemarks = (remarks) =>
  remarks === undefined ||
  (typeof remarks === "string" && remarks.trim().length <= 500);

const getSummary = (attendance) => ({
  present: attendance.filter((record) => record.status === "present").length,
  absent: attendance.filter((record) => record.status === "absent").length,
  late: attendance.filter((record) => record.status === "late").length,
  leave: attendance.filter((record) => record.status === "leave").length,
});

const studentFields = "name admissionNumber course phone status";

const getUtcDateKey = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
};

const getUniqueAttendanceDays = (attendance) => {
  const today = new Date().toISOString().slice(0, 10);
  const uniqueByStudentDate = new Map();

  attendance.forEach((record) => {
    const dateKey = getUtcDateKey(record.date);
    if (!dateKey || dateKey > today) return;

    const studentReference =
      record.student && typeof record.student === "object"
        ? record.student._id || record.student
        : record.student;
    if (!studentReference) return;
    const studentId = String(studentReference);
    const key = `${studentId}:${dateKey}`;
    if (!uniqueByStudentDate.has(key)) uniqueByStudentDate.set(key, record);
  });

  return [...uniqueByStudentDate.values()].sort(
    (left, right) => new Date(right.date) - new Date(left.date)
  );
};

const getTeacherStudentIds = async (req) => {
  if (req.user.role !== "teacher") return null;
  const courses = await getTeacherCourseNames(req.user.id, req.user.email);
  if (!courses.length) return [];
  return Student.distinct("_id", { course: { $in: courses } });
};

const isInTeacherStudentScope = (studentIds, studentId) =>
  studentIds === null ||
  studentIds.some((allowedId) => String(allowedId) === String(studentId));

// Students can only request their own history through their authenticated email.
router.get("/me", protect, authorize("student"), async (req, res) => {
  try {
    const email = req.user.email.trim().toLowerCase();
    const student = await Student.findOne({ email, status: "active" })
      .select("name admissionNumber")
      .lean();

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "No active student record is linked to this account.",
      });
    }

    const allAttendance = await Attendance.find({ student: student._id })
      .select("student date status remarks updatedAt")
      .sort({ updatedAt: -1, date: -1 })
      .lean();
    const attendance = getUniqueAttendanceDays(allAttendance);
    const summary = getSummary(attendance);
    const totalClasses = attendance.length;
    const attendancePercentage = totalClasses
      ? Number((((summary.present + summary.late) / totalClasses) * 100).toFixed(2))
      : 0;

    return res.json({
      success: true,
      attendanceReport: {
        student,
        totalClasses,
        summary,
        attendancePercentage,
        attendance,
      },
    });
  } catch (error) {
    console.error("Student attendance report failed:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to load attendance history.",
    });
  }
});

// Shared, active enrollment roster for Admin and Teacher attendance workflows.
router.get(
  "/students",
  protect,
  authorizeAttendanceManager,
  async (req, res) => {
    try {
      const filter = { status: "active" };
      const teacherCourses =
        req.user.role === "teacher"
          ? await getTeacherCourseNames(req.user.id, req.user.email)
          : null;
      if (teacherCourses !== null) filter.course = { $in: teacherCourses };
      if (req.query.course !== undefined) {
        if (typeof req.query.course !== "string" || !req.query.course.trim()) {
          return res.status(400).json({
            success: false,
            message: "Course filter is invalid.",
          });
        }
        const course = req.query.course.trim();
        if (
          req.user.role === "teacher" &&
          (!teacherCourses.length ||
            !teacherCourses.some(
              (assignedCourse) =>
                assignedCourse.toLowerCase() === course.toLowerCase()
            ))
        ) {
          return res.status(403).json({
            success: false,
            message: "You can view attendance only for courses assigned to you.",
          });
        }
        filter.course =
          teacherCourses !== null
            ? teacherCourses.find(
                (assignedCourse) =>
                  assignedCourse.toLowerCase() === course.toLowerCase()
              )
            : course;
      }

      const [students, allCourses] = await Promise.all([
        Student.find(filter)
          .select("name admissionNumber course phone status")
          .sort({ name: 1, admissionNumber: 1 })
          .lean(),
        Student.distinct("course", { status: "active" }),
      ]);
      const courses =
        teacherCourses === null
          ? allCourses
          : allCourses.filter((course) => teacherCourses.includes(course));

      return res.json({
        success: true,
        students,
        courses: courses.filter(Boolean).sort(),
      });
    } catch (error) {
      console.error("Attendance student roster failed:", error.message);
      return res.status(500).json({
        success: false,
        message: "Unable to load attendance students.",
      });
    }
  }
);

// Mark or update one student's attendance for a calendar day.
router.post("/", protect, authorizeAttendanceManager, async (req, res) => {
  try {
    const body = req.body || {};
    const { student, status, remarks } = body;
    const day = parseDate(body.date);

    if (!mongoose.isObjectIdOrHexString(student)) {
      return res.status(400).json({
        success: false,
        message: "Invalid student ID.",
      });
    }
    if (!day) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid date in YYYY-MM-DD format.",
      });
    }
    if (!validStatuses.includes(status) || !isValidRemarks(remarks)) {
      return res.status(400).json({
        success: false,
        message: "Attendance status or remarks are invalid.",
      });
    }

    const teacherStudentIds = await getTeacherStudentIds(req);
    const existingStudent = isInTeacherStudentScope(teacherStudentIds, student)
      ? await Student.findById(student).select("_id")
      : null;
    if (!existingStudent) {
      return res.status(404).json({
        success: false,
        message:
          req.user.role === "teacher"
            ? "Student not found or not in a course assigned to you."
            : "Student not found.",
      });
    }

    let attendance = await Attendance.findOne({
      student,
      date: { $gte: day.start, $lt: day.end },
    }).sort({ updatedAt: -1, date: -1 });
    const updated = Boolean(attendance);

    if (attendance) {
      attendance.status = status;
      if (remarks !== undefined) attendance.remarks = remarks.trim();
      await attendance.save();
    } else {
      [attendance] = await Attendance.create([
        {
          student,
          date: day.start,
          status,
          remarks: typeof remarks === "string" ? remarks.trim() : "",
        },
      ]);
    }

    return res.status(updated ? 200 : 201).json({
      success: true,
      message: updated
        ? "Attendance updated successfully."
        : "Attendance marked successfully.",
      attendance,
    });
  } catch (error) {
    const duplicate = error.code === 11000;
    const invalid = error.name === "ValidationError" || error.name === "CastError";
    if (!duplicate && !invalid) {
      console.error("Attendance save failed:", error.message);
    }
    return res.status(duplicate ? 409 : invalid ? 400 : 500).json({
      success: false,
      message: duplicate
        ? "Attendance for this student and date already exists. Refresh and retry."
        : invalid
        ? "Attendance status, student, or date is invalid."
        : "Unable to save attendance.",
    });
  }
});

// Save the active roster as one date-scoped batch, updating existing records.
router.post("/bulk", protect, authorizeAttendanceManager, async (req, res) => {
  try {
    const body = req.body || {};
    const day = parseDate(body.date);
    const input = body.records;

    if (!day) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid date in YYYY-MM-DD format.",
      });
    }
    if (!Array.isArray(input) || input.length === 0 || input.length > 1000) {
      return res.status(400).json({
        success: false,
        message: "Attendance records must contain between 1 and 1000 students.",
      });
    }

    const seenStudents = new Set();
    for (const item of input) {
      if (
        !item ||
        !mongoose.isObjectIdOrHexString(item.student) ||
        !validStatuses.includes(item.status) ||
        !isValidRemarks(item.remarks)
      ) {
        return res.status(400).json({
          success: false,
          message: "One or more attendance entries are invalid.",
        });
      }
      if (seenStudents.has(String(item.student))) {
        return res.status(400).json({
          success: false,
          message: "A student can appear only once in an attendance batch.",
        });
      }
      seenStudents.add(String(item.student));
    }

    const studentIds = [...seenStudents];
    const teacherStudentIds = await getTeacherStudentIds(req);
    const existingStudents = await Student.find({ _id: { $in: studentIds } })
      .select("_id")
      .lean();
    if (existingStudents.length !== studentIds.length) {
      return res.status(404).json({
        success: false,
        message:
          req.user.role === "teacher"
            ? "One or more students are not in a course assigned to you."
            : "One or more students could not be found.",
      });
    }
    if (
      teacherStudentIds !== null &&
      existingStudents.some(
        (student) =>
          !isInTeacherStudentScope(teacherStudentIds, student._id)
      )
    ) {
      return res.status(403).json({
        success: false,
        message: "One or more students are not in a course assigned to you.",
      });
    }

    const existingRecords = await Attendance.find({
      student: { $in: studentIds },
      date: { $gte: day.start, $lt: day.end },
    })
      .sort({ updatedAt: -1, date: -1 })
      .select("_id student")
      .lean();
    const recordByStudent = new Map();
    existingRecords.forEach((record) => {
      const studentId = String(record.student);
      if (!recordByStudent.has(studentId)) {
        recordByStudent.set(studentId, record);
      }
    });

    const operations = input.map((item) => {
      const studentId = String(item.student);
      const current = recordByStudent.get(studentId);
      const values = {
        status: item.status,
        remarks: typeof item.remarks === "string" ? item.remarks.trim() : "",
      };

      if (current) {
        return {
          updateOne: {
            filter: { _id: current._id },
            update: { $set: values },
          },
        };
      }

      return {
        updateOne: {
          filter: { student: item.student, date: day.start },
          update: {
            $setOnInsert: {
              student: item.student,
              date: day.start,
              ...values,
            },
          },
          upsert: true,
        },
      };
    });

    const result = await Attendance.bulkWrite(operations, { ordered: true });
    return res.json({
      success: true,
      message: "Attendance saved successfully.",
      created: result.upsertedCount,
      updated: result.modifiedCount,
    });
  } catch (error) {
    const duplicate =
      error.code === 11000 ||
      error.writeErrors?.some((writeError) => writeError.code === 11000);
    if (!duplicate) {
      console.error("Bulk attendance save failed:", error.message);
    }
    return res.status(duplicate ? 409 : 500).json({
      success: false,
      message: duplicate
        ? "Attendance for this date changed during saving. Refresh the list and retry."
        : "Unable to save attendance records.",
    });
  }
});

// Get all attendance records for Admin and Teacher history and reports.
router.get("/", protect, authorizeAttendanceManager, async (req, res) => {
  try {
    const teacherStudentIds = await getTeacherStudentIds(req);
    const filter =
      teacherStudentIds === null
        ? {}
        : { student: { $in: teacherStudentIds } };
    const attendance = await Attendance.find(filter)
      .populate("student", studentFields)
      .sort({ updatedAt: -1, date: -1 })
      .lean();

    return res.json({
      success: true,
      totalRecords: attendance.length,
      attendance,
    });
  } catch (error) {
    console.error("Attendance list failed:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to load attendance records.",
    });
  }
});

// Update an existing attendance record without accepting arbitrary model fields.
router.put("/:id", protect, authorizeAttendanceManager, async (req, res) => {
  try {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid attendance ID.",
      });
    }

    const body = req.body || {};
    const update = {};
    if (Object.prototype.hasOwnProperty.call(body, "status")) {
      if (!validStatuses.includes(body.status)) {
        return res.status(400).json({
          success: false,
          message: "Attendance status is invalid.",
        });
      }
      update.status = body.status;
    }
    if (Object.prototype.hasOwnProperty.call(body, "remarks")) {
      if (!isValidRemarks(body.remarks)) {
        return res.status(400).json({
          success: false,
          message: "Remarks must be 500 characters or fewer.",
        });
      }
      update.remarks = body.remarks.trim();
    }
    if (Object.keys(update).length === 0) {
      return res.status(400).json({
        success: false,
        message: "Provide a status or remarks value to update.",
      });
    }

    const teacherStudentIds = await getTeacherStudentIds(req);
    const attendance = await Attendance.findOneAndUpdate(
      {
        _id: req.params.id,
        ...(teacherStudentIds === null
          ? {}
          : { student: { $in: teacherStudentIds } }),
      },
      { $set: update },
      { new: true, runValidators: true }
    );
    if (!attendance) {
      return res.status(404).json({
        success: false,
        message: "Attendance record not found.",
      });
    }

    return res.json({
      success: true,
      message: "Attendance updated successfully.",
      attendance,
    });
  } catch (error) {
    console.error("Attendance update failed:", error.message);
    const invalid = error.name === "ValidationError" || error.name === "CastError";
    return res.status(invalid ? 400 : 500).json({
      success: false,
      message: invalid
        ? "Attendance update is invalid."
        : "Unable to update attendance.",
    });
  }
});

// Get attendance for one selected calendar date.
router.get("/report", protect, authorizeAttendanceManager, async (req, res) => {
  try {
    const day = parseDate(req.query.date);
    if (!day) {
      return res.status(400).json({
        success: false,
        message: "Please provide date in YYYY-MM-DD format.",
      });
    }

    const teacherStudentIds = await getTeacherStudentIds(req);
    const attendance = await Attendance.find({
      date: { $gte: day.start, $lt: day.end },
      ...(teacherStudentIds === null
        ? {}
        : { student: { $in: teacherStudentIds } }),
    })
      .populate("student", studentFields)
      .sort({ updatedAt: -1, date: -1 })
      .lean();
    const uniqueAttendance = getUniqueAttendanceDays(attendance);

    return res.json({
      success: true,
      date: req.query.date,
    totalRecords: uniqueAttendance.length,
    summary: getSummary(uniqueAttendance),
      attendance,
    });
  } catch (error) {
    console.error("Attendance date report failed:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to load the attendance report.",
    });
  }
});

// Get an Admin-only report for one specified student.
router.get(
  "/student/:studentId",
  protect,
  authorizeAttendanceManager,
  async (req, res) => {
    try {
      const { studentId } = req.params;
      if (!mongoose.isObjectIdOrHexString(studentId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid student ID.",
        });
      }

      const teacherStudentIds = await getTeacherStudentIds(req);
      if (!isInTeacherStudentScope(teacherStudentIds, studentId)) {
        return res.status(404).json({
          success: false,
          message: "Student not found.",
        });
      }

      const student = await Student.findById(studentId)
        .select("name admissionNumber")
        .lean();
      if (!student) {
        return res.status(404).json({
          success: false,
          message: "Student not found.",
        });
      }

      const allAttendance = await Attendance.find({ student: studentId })
        .sort({ updatedAt: -1, date: -1 })
        .lean();
      const attendance = getUniqueAttendanceDays(allAttendance);
      const summary = getSummary(attendance);
      const totalRecords = attendance.length;
      const attendancePercentage = totalRecords
        ? Number((((summary.present + summary.late) / totalRecords) * 100).toFixed(2))
        : 0;

      return res.json({
        success: true,
        student,
        totalRecords,
        summary,
        attendancePercentage,
        attendance,
      });
    } catch (error) {
      console.error("Individual attendance report failed:", error.message);
      return res.status(500).json({
        success: false,
        message: "Unable to load the student attendance report.",
      });
    }
  }
);

module.exports = router;
