const mongoose = require("mongoose");

const feeSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true,
    },

    totalFee: {
      type: Number,
      required: true,
      min: 0,
    },

    paidAmount: {
      type: Number,
      default: 0,
      min: 0,
    },

    remainingAmount: {
      type: Number,
      default: 0,
      min: 0,
    },

    dueDate: {
      type: Date,
      required: true,
    },

    remarks: {
      type: String,
      trim: true,
      default: "",
    },

    status: {
      type: String,
      enum: ["paid", "partial", "unpaid"],
      default: "unpaid",
    },

    installments: [
      {
        amount: {
          type: Number,
          required: true,
        },
        paidDate: {
          type: Date,
        },
        dueDate: {
          type: Date,
          required: true,
        },
        status: {
          type: String,
          enum: ["paid", "unpaid"],
          default: "unpaid",
        },
      },
    ],
    payments: [
  {
    amount: {
      type: Number,
      required: true,
    },
    receiptNumber: {
      type: String,
      required: true,
    },
    paymentDate: {
      type: Date,
      default: Date.now,
    },
    paymentMethod: {
      type: String,
      enum: ["cash", "bank", "online"],
      default: "cash",
    },
  },
],

  },
  { timestamps: true }
);

module.exports = mongoose.model("Fee", feeSchema);