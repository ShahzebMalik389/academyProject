
const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");

const Assignment = require("../models/Assignment");
const Student = require("../models/Student");
const { protect, authorize } = require("../middleware/authMiddleware");
const {
  getTeacherProfile,
  getTeacherCourseNames,
} = require("../services/teacherAccessService");

// Current student's assignments for their enrolled course, with only their own submission.
router.get(
  "/me",
  protect,
  authorize("student"),
  async (req, res) => {
    try {
      const student = await Student.findOne({
        email: req.user.email,
        status: "active",
      }).select("_id course");

      if (!student) {
        return res.status(404).json({
          success: false,
          message: "No active student record is linked to this account.",
        });
      }

      const assignments = await Assignment.find({ course: student.course })
        .populate("teacher", "name email")
        .sort({ dueDate: 1 });

      const studentAssignments = assignments.map((assignment) => {
        const result = assignment.toObject();
        result.submissions = result.submissions.filter(
          (submission) => String(submission.student) === String(student._id)
        );
        return result;
      });

      res.json({
        success: true,
        totalAssignments: studentAssignments.length,
        assignments: studentAssignments,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: "Unable to load student assignments.",
      });
    }
  }
);

// Create Assignment (Teacher)
router.post(
  "/",
  protect,
  authorize("teacher"),
  async (req, res) => {
    try {
      const body = req.body || {};
      const title = typeof body.title === "string" ? body.title.trim() : "";
      const description =
        typeof body.description === "string" ? body.description.trim() : "";
      const instructions =
        typeof body.instructions === "string" ? body.instructions.trim() : "";
      const course = typeof body.course === "string" ? body.course.trim() : "";
      const dueDateInput =
        typeof body.dueDate === "string" ? body.dueDate.trim() : "";
      const dueDate = dueDateInput ? new Date(dueDateInput) : new Date(NaN);

      if (
        !title ||
        !description ||
        !course ||
        !dueDateInput ||
        title.length > 160 ||
        description.length > 4000 ||
        instructions.length > 4000 ||
        Number.isNaN(dueDate.getTime())
      ) {
        return res.status(400).json({
          success: false,
          message: "Assignment fields are invalid or incomplete.",
        });
      }

      const courses = await getTeacherCourseNames(req.user.id, req.user.email);
      const assignedCourse = courses.find(
        (value) => value.toLowerCase() === course.toLowerCase()
      );
      if (!assignedCourse) {
        return res.status(403).json({
          success: false,
          message: "You can create assignments only for courses assigned to you.",
        });
      }

      const teacher = await getTeacherProfile(req.user.id, req.user.email);
      if (!teacher) {
        return res.status(403).json({
          success: false,
          message: "An active teacher profile is required to create assignments.",
        });
      }

      const assignment = await Assignment.create({
        title,
        description,
        instructions,
        course: assignedCourse,
        subject: teacher.subject,
        dueDate,
        fileUrl: typeof body.fileUrl === "string" ? body.fileUrl.trim() : "",
        teacher: req.user.id,
      });

      res.status(201).json({
        success: true,
        message: "Assignment created successfully",
        assignment,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }
);

router.put("/:id", protect, authorize("teacher"), async (req, res) => {
  try {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid assignment ID.",
      });
    }

    const assignment = await Assignment.findOne({
      _id: req.params.id,
      teacher: req.user.id,
    });
    if (!assignment) {
      return res.status(404).json({
        success: false,
        message: "Assignment not found or not assigned to you.",
      });
    }

    const body = req.body || {};
    const updates = {};
    for (const field of ["title", "description", "instructions"]) {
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
    if (updates.title !== undefined && (!updates.title || updates.title.length > 160)) {
      return res.status(400).json({
        success: false,
        message: "Assignment title is required and must be 160 characters or fewer.",
      });
    }
    if (
      updates.description !== undefined &&
      (!updates.description || updates.description.length > 4000)
    ) {
      return res.status(400).json({
        success: false,
        message: "Assignment description is required and must be 4000 characters or fewer.",
      });
    }
    if (updates.instructions !== undefined && updates.instructions.length > 4000) {
      return res.status(400).json({
        success: false,
        message: "Instructions must be 4000 characters or fewer.",
      });
    }

    if (Object.prototype.hasOwnProperty.call(body, "course")) {
      if (typeof body.course !== "string" || !body.course.trim()) {
        return res.status(400).json({
          success: false,
          message: "Select a valid course.",
        });
      }
      const courses = await getTeacherCourseNames(req.user.id, req.user.email);
      const assignedCourse = courses.find(
        (course) => course.toLowerCase() === body.course.trim().toLowerCase()
      );
      if (!assignedCourse) {
        return res.status(403).json({
          success: false,
          message: "You can edit assignments only for courses assigned to you.",
        });
      }
      if (
        assignedCourse.toLowerCase() !== assignment.course.toLowerCase() &&
        assignment.submissions.length > 0
      ) {
        return res.status(409).json({
          success: false,
          message: "An assignment's course cannot be changed after students have submitted work.",
        });
      }
      updates.course = assignedCourse;
    }

    if (Object.prototype.hasOwnProperty.call(body, "dueDate")) {
      if (
        typeof body.dueDate !== "string" ||
        !body.dueDate.trim() ||
        Number.isNaN(new Date(body.dueDate).getTime())
      ) {
        return res.status(400).json({
          success: false,
          message: "Enter a valid assignment due date.",
        });
      }
      updates.dueDate = new Date(body.dueDate);
    }
    if (!Object.keys(updates).length) {
      return res.status(400).json({
        success: false,
        message: "Provide at least one assignment field to update.",
      });
    }

    assignment.set(updates);
    await assignment.save();
    return res.json({
      success: true,
      message: "Assignment updated successfully.",
      assignment,
    });
  } catch (error) {
    console.error("Teacher assignment update failed:", error.message);
    const invalid =
      error.name === "ValidationError" || error.name === "CastError";
    return res.status(invalid ? 400 : 500).json({
      success: false,
      message: invalid
        ? "Assignment details are invalid."
        : "Unable to update the assignment.",
    });
  }
});

// Get All Assignments (Admin & Teacher)
router.get(
  "/",
  protect,
  authorize("admin", "teacher"),
  async (req, res) => {
    try {
      const filter = req.user.role === "teacher" ? { teacher: req.user.id } : {};
      let query = Assignment.find(filter)
        .populate("teacher", "name email")
        .sort({ createdAt: -1 });
      if (req.user.role === "teacher") {
        query = query.populate(
          "submissions.student",
          "name admissionNumber"
        );
      }
      const assignments = await query;

      res.json({
        success: true,
        totalAssignments: assignments.length,
        assignments,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }
);

// Submit Assignment (Student)
router.post(
  "/:id/submit",
  protect,
  authorize("student"),
  async (req, res) => {
    try {
      const { fileUrl } = req.body;

      if (typeof fileUrl !== "string" || !fileUrl.trim()) {
        return res.status(400).json({
          success: false,
          message: "Assignment file URL is required",
        });
      }

      let submissionUrl;
      try {
        submissionUrl = new URL(fileUrl.trim());
      } catch {
        return res.status(400).json({
          success: false,
          message: "Assignment file URL must be a valid HTTP or HTTPS URL.",
        });
      }

      if (!["http:", "https:"].includes(submissionUrl.protocol)) {
        return res.status(400).json({
          success: false,
          message: "Assignment file URL must use HTTP or HTTPS.",
        });
      }

      if (!mongoose.isObjectIdOrHexString(req.params.id)) {
        return res.status(400).json({
          success: false,
          message: "Invalid assignment ID.",
        });
      }

      const assignment = await Assignment.findById(req.params.id);

      if (!assignment) {
        return res.status(404).json({
          success: false,
          message: "Assignment not found",
        });
      }

      const studentExists = await Student.findOne({
        email: req.user.email,
        status: "active",
      });

      if (!studentExists) {
        return res.status(404).json({
          success: false,
          message: "Student record not found",
        });
      }

      if (assignment.course !== studentExists.course) {
        return res.status(403).json({
          success: false,
          message: "This assignment is not assigned to your course.",
        });
      }

      const alreadySubmitted = assignment.submissions.some(
        (submission) =>
          submission.student.toString() === studentExists._id.toString()
      );

      if (alreadySubmitted) {
        return res.status(400).json({
          success: false,
          message: "Assignment already submitted",
        });
      }

      assignment.submissions.push({
        student: studentExists._id,
        fileUrl: submissionUrl.toString(),
      });

      await assignment.save();
      const ownSubmission = assignment.submissions.find(
        (submission) =>
          submission.student.toString() === studentExists._id.toString()
      );

      res.status(200).json({
        success: true,
        message: "Assignment submitted successfully",
        submission: ownSubmission,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }
);
// Grade Assignment (Teacher)
router.put(
  "/:id/grade/:submissionId",
  protect,
  authorize("teacher"),
  async (req, res) => {
    try {
      if (
        !mongoose.isObjectIdOrHexString(req.params.id) ||
        !mongoose.isObjectIdOrHexString(req.params.submissionId)
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid assignment or submission ID.",
        });
      }

      const { marks, feedback } = req.body;

      if (marks === undefined || marks < 0 || marks > 100) {
        return res.status(400).json({
          success: false,
          message: "Marks must be between 0 and 100",
        });
      }

      const assignment = await Assignment.findOne({
        _id: req.params.id,
        teacher: req.user.id,
      });

      if (!assignment) {
        return res.status(404).json({
          success: false,
          message: "Assignment not found or not assigned to you",
        });
      }

      const submission = assignment.submissions.id(
        req.params.submissionId
      );

      if (!submission) {
        return res.status(404).json({
          success: false,
          message: "Submission not found",
        });
      }

      submission.marks = marks;
      submission.feedback = feedback || "";
      submission.status = "graded";

      await assignment.save();

      res.json({
        success: true,
        message: "Assignment graded successfully",
        submission,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }
);

module.exports = router;
