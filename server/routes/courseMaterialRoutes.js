const express = require("express");
const mongoose = require("mongoose");

const CourseMaterial = require("../models/CourseMaterial");
const Student = require("../models/Student");
const { protect, authorize } = require("../middleware/authMiddleware");
const { getTeacherCourseNames, getTeacherProfile } = require("../services/teacherAccessService");

const router = express.Router();
const materialTypes = ["PDF", "Notes", "Video", "Document", "External Link", "Quiz"];

const parseUploadDate = (value) => {
  if (value === undefined || value === "") return new Date();
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value
    ? null
    : date;
};

const parseMaterial = (body = {}) => {
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const description =
    body.description === undefined
      ? ""
      : typeof body.description === "string"
      ? body.description.trim()
      : null;
  const course = typeof body.course === "string" ? body.course.trim() : "";
  const type = body.type;
  const url = typeof body.url === "string" ? body.url.trim() : "";
  const uploadedAt = parseUploadDate(body.uploadedAt);

  if (
    !title ||
    title.length > 160 ||
    description === null ||
    description.length > 2000 ||
    !course ||
    course.length > 120 ||
    !materialTypes.includes(type) ||
    !url ||
    url.length > 2048 ||
    !isHttpUrl(url) ||
    !uploadedAt
  ) {
    return { error: "Enter a title, course, supported type, valid HTTP(S) URL, and valid upload date." };
  }

  return {
    values: {
      title,
      description,
      course,
      type,
      url: new URL(url).toString(),
      uploadedAt,
    },
  };
};

function isHttpUrl(value) {
  try {
    const url = new URL(value);
    return (
      (url.protocol === "http:" || url.protocol === "https:") &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}

const resolveTeacherCourse = async (req, requestedCourse) => {
  const teacher = await getTeacherProfile(req.user.id, req.user.email);
  if (!teacher) {
    return { error: { status: 403, message: "An active teacher profile is required." } };
  }

  const courses = await getTeacherCourseNames(req.user.id, req.user.email);
  const canonicalCourse = courses.find(
    (course) => course.toLowerCase() === requestedCourse.toLowerCase()
  );
  if (!canonicalCourse) {
    return {
      error: {
        status: 403,
        message: "You can manage materials only for courses assigned to you.",
      },
    };
  }
  return { course: canonicalCourse };
};

const materialWithPermission = (material, userId, role) => {
  const result = material.toObject ? material.toObject() : material;
  return {
    ...result,
    canManage: role === "admin" || String(result.createdBy) === String(userId),
  };
};

router.get("/me", protect, authorize("student"), async (req, res) => {
  try {
    const email = req.user.email.trim().toLowerCase();
    const [student, linkedStudentCount] = await Promise.all([
      Student.findOne({ email, status: "active" }).select("_id course"),
      Student.countDocuments({ email, status: "active" }),
    ]);

    if (!student || linkedStudentCount !== 1) {
      return res.status(linkedStudentCount > 1 ? 409 : 404).json({
        success: false,
        message:
          linkedStudentCount > 1
            ? "This account is linked to multiple active student records."
            : "No active student record is linked to this account.",
      });
    }

    const materials = await CourseMaterial.find({ course: student.course })
      .select("title description course type url uploadedAt createdAt")
      .sort({ uploadedAt: -1, createdAt: -1 });

    return res.json({
      success: true,
      totalMaterials: materials.length,
      materials,
    });
  } catch (error) {
    console.error("Student course materials lookup failed:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to load course materials.",
    });
  }
});

router.get("/", protect, authorize("admin", "teacher"), async (req, res) => {
  try {
    const filter = {};
    if (req.user.role === "teacher") {
      const teacher = await getTeacherProfile(req.user.id, req.user.email);
      if (!teacher) {
        return res.status(403).json({
          success: false,
          message: "An active teacher profile is required.",
        });
      }
      const courses = await getTeacherCourseNames(req.user.id, req.user.email);
      filter.course = { $in: courses };
    }

    const materials = await CourseMaterial.find(filter)
      .select("title description course type url createdBy uploadedAt createdAt")
      .sort({ uploadedAt: -1, createdAt: -1 })
      .lean();

    return res.json({
      success: true,
      totalMaterials: materials.length,
      materials: materials.map((material) =>
        materialWithPermission(material, req.user.id, req.user.role)
      ),
    });
  } catch (error) {
    console.error("Course material list failed:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to load course materials.",
    });
  }
});

router.post("/", protect, authorize("admin", "teacher"), async (req, res) => {
  try {
    const parsed = parseMaterial(req.body);
    if (parsed.error) {
      return res.status(400).json({ success: false, message: parsed.error });
    }

    if (req.user.role === "teacher") {
      const result = await resolveTeacherCourse(req, parsed.values.course);
      if (result.error) {
        return res.status(result.error.status).json({
          success: false,
          message: result.error.message,
        });
      }
      parsed.values.course = result.course;
    }

    const material = await CourseMaterial.create({
      ...parsed.values,
      createdBy: req.user.id,
    });
    return res.status(201).json({
      success: true,
      message: "Course material added successfully.",
      material: materialWithPermission(material, req.user.id, req.user.role),
    });
  } catch (error) {
    const invalid = error.name === "ValidationError" || error.name === "CastError";
    if (!invalid) console.error("Course material creation failed:", error.message);
    return res.status(invalid ? 400 : 500).json({
      success: false,
      message: invalid ? "Course material details are invalid." : "Unable to add course material.",
    });
  }
});

router.put("/:id", protect, authorize("admin", "teacher"), async (req, res) => {
  try {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid course material ID.",
      });
    }

    const filter = { _id: req.params.id };
    if (req.user.role === "teacher") {
      const teacher = await getTeacherProfile(req.user.id, req.user.email);
      const courses = await getTeacherCourseNames(req.user.id, req.user.email);
      if (!teacher) {
        return res.status(403).json({
          success: false,
          message: "An active teacher profile is required.",
        });
      }
      filter.createdBy = req.user.id;
      filter.course = { $in: courses };
    }
    const material = await CourseMaterial.findOne(filter);
    if (!material) {
      return res.status(404).json({
        success: false,
        message: "Course material not found or you do not own it.",
      });
    }

    const parsed = parseMaterial(req.body);
    if (parsed.error) {
      return res.status(400).json({ success: false, message: parsed.error });
    }
    if (req.user.role === "teacher") {
      const result = await resolveTeacherCourse(req, parsed.values.course);
      if (result.error) {
        return res.status(result.error.status).json({
          success: false,
          message: result.error.message,
        });
      }
      parsed.values.course = result.course;
    }

    material.set(parsed.values);
    await material.save();
    return res.json({
      success: true,
      message: "Course material updated successfully.",
      material: materialWithPermission(material, req.user.id, req.user.role),
    });
  } catch (error) {
    const invalid = error.name === "ValidationError" || error.name === "CastError";
    if (!invalid) console.error("Course material update failed:", error.message);
    return res.status(invalid ? 400 : 500).json({
      success: false,
      message: invalid ? "Course material details are invalid." : "Unable to update course material.",
    });
  }
});

router.delete("/:id", protect, authorize("admin", "teacher"), async (req, res) => {
  try {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid course material ID.",
      });
    }

    const filter = { _id: req.params.id };
    if (req.user.role === "teacher") {
      const teacher = await getTeacherProfile(req.user.id, req.user.email);
      const courses = await getTeacherCourseNames(req.user.id, req.user.email);
      if (!teacher) {
        return res.status(403).json({
          success: false,
          message: "An active teacher profile is required.",
        });
      }
      filter.createdBy = req.user.id;
      filter.course = { $in: courses };
    }
    const material = await CourseMaterial.findOne(filter).select("_id");
    if (!material) {
      return res.status(404).json({
        success: false,
        message: "Course material not found or you do not own it.",
      });
    }

    await CourseMaterial.deleteOne({ _id: material._id });
    return res.json({
      success: true,
      message: "Course material deleted successfully.",
    });
  } catch (error) {
    console.error("Course material deletion failed:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to delete course material.",
    });
  }
});

module.exports = router;
