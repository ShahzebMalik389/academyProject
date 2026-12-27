const crypto = require("crypto");
const express = require("express");
const mongoose = require("mongoose");

const Admission = require("../models/Admission");
const Student = require("../models/Student");
const User = require("../models/User");
const { protect, authorize } = require("../middleware/authMiddleware");
const { enrollStudentWithAccount } = require("../services/studentEnrollmentService");
const { sendStudentWelcomeEmail } = require("../services/studentCredentialEmailService");

const router = express.Router();
const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

const createAdmissionNumber = async (session) => {
  const year = new Date().getUTCFullYear();
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const admissionNumber = `MELCA-${year}-${crypto
      .randomBytes(5)
      .toString("hex")
      .toUpperCase()}`;
    const existing = await Student.exists({ admissionNumber }).session(session);
    if (!existing) return admissionNumber;
  }
  const error = new Error("Unable to generate a unique admission number.");
  error.status = 503;
  throw error;
};

const getErrorStatus = (error) => {
  if (error.status) return error.status;
  if (error.code === 11000) return 409;
  if (
    error.codeName === "IllegalOperation" ||
    /Transaction numbers are only allowed|replica set/i.test(error.message || "")
  ) {
    return 503;
  }
  if (error.name === "ValidationError" || error.name === "CastError") return 400;
  return 500;
};

const sendAndRecordCredentialsEmail = async ({
  admissionId,
  student,
  temporaryPassword,
}) => {
  let emailSent = false;
  try {
    await sendStudentWelcomeEmail({
      studentName: student.name,
      admissionNumber: student.admissionNumber,
      email: student.email,
      temporaryPassword,
    });
    emailSent = true;
  } catch (error) {
    console.error(
      "Admission credential email delivery failed:",
      error.code || error.name || "unknown"
    );
  }

  const credentialEmailStatus = emailSent ? "sent" : "failed";
  try {
    await Admission.findByIdAndUpdate(admissionId, {
      $set: {
        credentialEmailStatus,
        ...(emailSent ? { credentialEmailSentAt: new Date() } : {}),
      },
    });
    return { emailSent, credentialEmailStatus };
  } catch (error) {
    console.error(
      "Admission email status update failed:",
      error.name || "unknown",
      error.code || "no code"
    );
    return { emailSent, credentialEmailStatus: "pending" };
  }
};

// Public visitors can submit only application fields; enrollment/status fields are server-managed.
router.post("/", async (req, res) => {
  try {
    const body = req.body || {};
    const application = {
      firstName: typeof body.firstName === "string" ? body.firstName.trim() : "",
      lastName: typeof body.lastName === "string" ? body.lastName.trim() : "",
      email: typeof body.email === "string" ? body.email.trim().toLowerCase() : "",
      phone: typeof body.phone === "string" ? body.phone.trim() : "",
      courseType: typeof body.courseType === "string" ? body.courseType.trim() : "",
      course: typeof body.course === "string" ? body.course.trim() : "",
      city: typeof body.city === "string" ? body.city.trim() : "",
      gender: typeof body.gender === "string" ? body.gender.trim() : "",
    };

    if (
      !application.firstName ||
      !application.lastName ||
      !isValidEmail(application.email) ||
      !application.phone ||
      !application.courseType ||
      !application.course ||
      !application.city ||
      !application.gender
    ) {
      return res.status(400).json({
        success: false,
        message: "Complete all required application fields with a valid email address.",
      });
    }

    const admission = await Admission.create({
      ...application,
      status: "pending",
    });
    return res.status(201).json({
      success: true,
      message: "Admission application submitted successfully.",
      admission,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: "Unable to submit the admission application.",
    });
  }
});

// Admission applications are private and available only to Admin.
router.get("/", protect, authorize("admin"), async (req, res) => {
  try {
    const admissions = await Admission.find()
      .populate("student", "name admissionNumber")
      .sort({ createdAt: -1 })
      .lean();
    return res.json({
      success: true,
      totalAdmissions: admissions.length,
      admissions,
    });
  } catch (error) {
    console.error("Admission list failed:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to load admission applications.",
    });
  }
});

// Enroll an applicant atomically with the linked User account and admission update.
router.post(
  "/:id/approve",
  protect,
  authorize("admin"),
  async (req, res) => {
    let session;
    try {
      if (!mongoose.isObjectIdOrHexString(req.params.id)) {
        return res.status(400).json({
          success: false,
          message: "Invalid admission ID.",
        });
      }

      const guardianName =
        typeof req.body?.guardianName === "string" ? req.body.guardianName.trim() : "";
      const guardianPhone =
        typeof req.body?.guardianPhone === "string" ? req.body.guardianPhone.trim() : "";
      if (!guardianName || !guardianPhone) {
        return res.status(400).json({
          success: false,
          message: "Enter the student's guardian name and phone before enrollment.",
        });
      }

      const temporaryPassword = crypto.randomBytes(24).toString("hex");
      session = await mongoose.startSession();
      let enrolledStudent;
      let enrolledAdmission;
      await session.withTransaction(async () => {
        const admission = await Admission.findById(req.params.id).session(session);
        if (!admission) {
          const error = new Error("Admission application not found.");
          error.status = 404;
          throw error;
        }
        if (admission.student) {
          const error = new Error("This application has already been enrolled.");
          error.status = 409;
          throw error;
        }
        if (admission.status === "rejected") {
          const error = new Error("Mark this application as pending before enrolling it.");
          error.status = 409;
          throw error;
        }

        const studentData = {
          admissionNumber: await createAdmissionNumber(session),
          name: `${admission.firstName} ${admission.lastName}`.trim(),
          email: admission.email.trim().toLowerCase(),
          phone: admission.phone.trim(),
          guardianName,
          guardianPhone,
          course: admission.course.trim(),
          admissionDate: new Date(),
          status: "active",
        };
        enrolledStudent = await enrollStudentWithAccount(
          studentData,
          temporaryPassword,
          session,
          { mustChangePassword: true }
        );
        admission.student = enrolledStudent._id;
        admission.status = "approved";
        admission.enrolledAt = new Date();
        admission.credentialEmailStatus = "pending";
        admission.credentialEmailAttemptedAt = new Date();
        await admission.save({ session });
        enrolledAdmission = admission;
      });

      await session.endSession();
      session = null;
      const emailDelivery = await sendAndRecordCredentialsEmail({
        admissionId: enrolledAdmission._id,
        student: enrolledStudent,
        temporaryPassword,
      });

      return res.status(200).json({
        success: true,
        message: emailDelivery.emailSent
          ? "Student enrolled successfully. Gmail accepted the credentials email."
          : "Student enrolled successfully, but credential email delivery failed. Admin can retry.",
        admission: {
          _id: enrolledAdmission._id,
          status: enrolledAdmission.status,
          credentialEmailStatus: emailDelivery.credentialEmailStatus,
          credentialEmailAttemptedAt: enrolledAdmission.credentialEmailAttemptedAt,
        },
        student: {
          _id: enrolledStudent._id,
          name: enrolledStudent.name,
          email: enrolledStudent.email,
          admissionNumber: enrolledStudent.admissionNumber,
        },
        emailSent: emailDelivery.emailSent,
      });
    } catch (error) {
      const status = getErrorStatus(error);
      if (status >= 500) {
        console.error("Admission enrollment failed:", error.name, error.code || "no code");
      }
      return res.status(status).json({
        success: false,
        message:
          status === 409
            ? error.message
            : status === 503
            ? "Safe enrollment requires MongoDB transactions. Check the database replica-set configuration and retry."
            : status === 400
            ? "Admission enrollment details are invalid."
            : status === 404
            ? error.message
            : "Unable to approve and enroll this application.",
      });
    } finally {
      if (session) await session.endSession();
    }
  }
);

router.post(
  "/:id/resend-credentials",
  protect,
  authorize("admin"),
  async (req, res) => {
    let session;
    try {
      if (!mongoose.isObjectIdOrHexString(req.params.id)) {
        return res.status(400).json({
          success: false,
          message: "Invalid admission ID.",
        });
      }

      const temporaryPassword = crypto.randomBytes(24).toString("hex");
      session = await mongoose.startSession();
      let student;
      let admission;
      await session.withTransaction(async () => {
        admission = await Admission.findById(req.params.id).session(session);
        if (!admission) {
          const error = new Error("Admission application not found.");
          error.status = 404;
          throw error;
        }
        if (!admission.student || admission.status !== "approved") {
          const error = new Error("Only an enrolled student can receive credentials.");
          error.status = 409;
          throw error;
        }
        if (["pending", "sent"].includes(admission.credentialEmailStatus)) {
          const error = new Error(
            admission.credentialEmailStatus === "sent"
              ? "Credentials email was already accepted by Gmail."
              : "A credentials email attempt is already in progress."
          );
          error.status = 409;
          throw error;
        }

        student = await Student.findById(admission.student).session(session);
        const admissionEmail = admission.email.trim().toLowerCase();
        const studentEmail = student?.email?.trim().toLowerCase();
        if (!student || !admissionEmail || studentEmail !== admissionEmail) {
          const error = new Error("The enrolled student does not match the application email.");
          error.status = 409;
          throw error;
        }

        const user = await User.findOne({
          email: studentEmail,
          role: "student",
        }).session(session);
        if (!user || !user.isActive || student.status !== "active") {
          const error = new Error("No active student account is linked to this application.");
          error.status = 409;
          throw error;
        }

        user.password = temporaryPassword;
        user.mustChangePassword = true;
        await user.save({ session });

        admission.credentialEmailStatus = "pending";
        admission.credentialEmailAttemptedAt = new Date();
        admission.credentialEmailSentAt = undefined;
        await admission.save({ session });
      });

      await session.endSession();
      session = null;
      const emailDelivery = await sendAndRecordCredentialsEmail({
        admissionId: admission._id,
        student,
        temporaryPassword,
      });

      return res.json({
        success: true,
        message: emailDelivery.emailSent
          ? "Gmail accepted the replacement credentials email."
          : "The student password was rotated, but email delivery failed. You can retry.",
        student: {
          name: student.name,
          email: student.email,
          admissionNumber: student.admissionNumber,
        },
        emailSent: emailDelivery.emailSent,
        credentialEmailStatus: emailDelivery.credentialEmailStatus,
      });
    } catch (error) {
      const status = getErrorStatus(error);
      if (status >= 500) {
        console.error("Credential email retry failed:", error.name, error.code || "no code");
      }
      return res.status(status).json({
        success: false,
        message:
          status === 409 || status === 404
            ? error.message
            : status === 503
            ? "Safe credential retry requires MongoDB transactions. Check the database replica-set configuration and retry."
            : "Unable to resend the student credentials email.",
      });
    } finally {
      if (session) await session.endSession();
    }
  }
);

// Approval must use the enrollment endpoint; status changes cannot enroll applicants.
router.put("/:id", protect, authorize("admin"), async (req, res) => {
  try {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid admission ID.",
      });
    }

    const { status } = req.body || {};
    if (!["pending", "rejected"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Status must be pending or rejected. Use approval to enroll a student.",
      });
    }

    const admission = await Admission.findOneAndUpdate(
      {
        _id: req.params.id,
        student: null,
        status: { $ne: "approved" },
      },
      { $set: { status } },
      { new: true, runValidators: true }
    ).populate("student", "name admissionNumber");

    if (!admission) {
      const existing = await Admission.findById(req.params.id).select("_id");
      return res.status(existing ? 409 : 404).json({
        success: false,
        message: existing
          ? "An enrolled or approved application cannot be moved to another status."
          : "Admission application not found.",
      });
    }
    return res.json({
      success: true,
      message: "Admission status updated successfully.",
      admission,
    });
  } catch (error) {
    const status = getErrorStatus(error);
    if (status >= 500) console.error("Admission status update failed:", error.message);
    return res.status(status).json({
      success: false,
      message: status === 400 ? "Admission status is invalid." : "Unable to update admission status.",
    });
  }
});

module.exports = router;
