
const mongoose = require("mongoose");

const admissionSchema = new mongoose.Schema(
  {
    firstName: {
      type: String,
      required: true,
      trim: true,
    },
    lastName: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
    },
    courseType: {
      type: String,
      required: true,
    },
    course: {
      type: String,
      required: true,
    },
    city: {
      type: String,
      required: true,
      trim: true,
    },
    gender: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
    },
    enrolledAt: {
      type: Date,
    },
    credentialEmailStatus: {
      type: String,
      enum: ["not_sent", "pending", "sent", "failed"],
      default: "not_sent",
    },
    credentialEmailAttemptedAt: {
      type: Date,
    },
    credentialEmailSentAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Admission", admissionSchema);
