const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");

const Fee = require("../models/Fee");
const Student = require("../models/Student");
const { protect, authorize } = require("../middleware/authMiddleware");

// Current student's own fee records and payment history
router.get(
  "/me",
  protect,
  authorize("student"),
  async (req, res) => {
    try {
      const student = await Student.findOne({
        email: req.user.email,
        status: "active",
      }).select("_id");

      if (!student) {
        return res.status(404).json({
          success: false,
          message: "No active student record is linked to this account.",
        });
      }

      const fees = await Fee.find({ student: student._id })
        .select("student totalFee paidAmount remainingAmount dueDate status installments payments")
        .sort({ createdAt: -1 });

      res.json({
        success: true,
        totalFees: fees.length,
        fees,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: "Unable to load student fee records.",
      });
    }
  }
);

// Create Fee (Admin)
router.post(
  "/",
  protect,
  authorize("admin"),
  async (req, res) => {
    try {
      const {
        student,
        totalFee,
        paidAmount = 0,
        dueDate,
        installments = [],
        remarks = "",
      } = req.body || {};

      if (!mongoose.isObjectIdOrHexString(student)) {
        return res.status(400).json({
          success: false,
          message: "Invalid student ID.",
        });
      }

      const numericTotalFee = Number(totalFee);
      const numericPaidAmount = Number(paidAmount);
      const totalFeeCents = Math.round(numericTotalFee * 100);
      const paidAmountCents = Math.round(numericPaidAmount * 100);
      const hasCentPrecision = (amount) =>
        Math.abs(amount * 100 - Math.round(amount * 100)) < 0.000001;
      const feeDueDate = new Date(dueDate);

      if (
        !Number.isFinite(numericTotalFee) ||
        !Number.isFinite(numericPaidAmount) ||
        totalFeeCents <= 0 ||
        paidAmountCents < 0 ||
        paidAmountCents > totalFeeCents ||
        !hasCentPrecision(numericTotalFee) ||
        !hasCentPrecision(numericPaidAmount) ||
        typeof dueDate !== "string" ||
        !dueDate.trim() ||
        Number.isNaN(feeDueDate.getTime()) ||
        typeof remarks !== "string" ||
        !Array.isArray(installments)
      ) {
        return res.status(400).json({
          success: false,
          message: "Enter valid fee, payment, due date, remarks, and installment details.",
        });
      }

      const remainingCents = totalFeeCents - paidAmountCents;
      const normalizedInstallments = [];
      let scheduledCents = 0;
      for (const installment of installments) {
        const amount = Number(installment && installment.amount);
        const amountCents = Math.round(amount * 100);
        const installmentDueDate = new Date(installment && installment.dueDate);
        if (
          !Number.isFinite(amount) ||
          amountCents <= 0 ||
          !hasCentPrecision(amount) ||
          typeof (installment && installment.dueDate) !== "string" ||
          !installment.dueDate.trim() ||
          Number.isNaN(installmentDueDate.getTime())
        ) {
          return res.status(400).json({
            success: false,
            message: "Each installment needs a positive amount and valid due date.",
          });
        }
        scheduledCents += amountCents;
        normalizedInstallments.push({
          amount: amountCents / 100,
          dueDate: installment.dueDate,
        });
      }

      if (
        normalizedInstallments.length > 0 &&
        scheduledCents !== remainingCents
      ) {
        return res.status(400).json({
          success: false,
          message: "If supplied, installments must equal the remaining balance.",
        });
      }

      const studentExists = await Student.findById(student);

      if (!studentExists) {
        return res.status(404).json({
          success: false,
          message: "Student not found",
        });
      }

      const existingFee = await Fee.exists({ student });
      if (existingFee) {
        return res.status(409).json({
          success: false,
          message: "A fee record already exists for this student.",
        });
      }

      const fee = await Fee.create({
        student,
        totalFee: totalFeeCents / 100,
        paidAmount: paidAmountCents / 100,
        remainingAmount: remainingCents / 100,
        dueDate: feeDueDate,
        remarks: remarks.trim(),
        status:
          remainingCents === 0
            ? "paid"
            : paidAmountCents > 0
            ? "partial"
            : "unpaid",
        installments: normalizedInstallments,
      });

      res.status(201).json({
        success: true,
        message: "Fee record created successfully",
        fee,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }
);

// Search student fields needed by Admin fee lookup
router.get(
  "/students/search",
  protect,
  authorize("admin"),
  async (req, res) => {
    try {
      const query = req.query.q;
      if (
        typeof query !== "string" ||
        !query.trim() ||
        query.trim().length > 100 ||
        /[\u0000-\u001F\u007F]/.test(query)
      ) {
        return res.status(400).json({
          success: false,
          message: "Enter a search term of 1 to 100 characters.",
        });
      }

      const escapedQuery = query.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const students = await Student.find({
        $or: [
          { name: { $regex: escapedQuery, $options: "i" } },
          { admissionNumber: { $regex: escapedQuery, $options: "i" } },
          { email: { $regex: escapedQuery, $options: "i" } },
        ],
      })
        .select("_id name admissionNumber email course")
        .sort({ name: 1, admissionNumber: 1 })
        .limit(20)
        .lean();
      const uniqueStudents = [
        ...new Map(students.map((student) => [String(student._id), student])).values(),
      ];

      return res.json({
        success: true,
        totalStudents: uniqueStudents.length,
        students: uniqueStudents,
      });
    } catch (error) {
      console.error("Admin fee student search failed:", error.message);
      return res.status(500).json({
        success: false,
        message: "Unable to search students for fee details.",
      });
    }
  }
);

// Update fee details without changing its payment or installment history
router.put(
  "/:id",
  protect,
  authorize("admin"),
  async (req, res) => {
    try {
      if (!mongoose.isObjectIdOrHexString(req.params.id)) {
        return res.status(400).json({
          success: false,
          message: "Invalid fee ID.",
        });
      }

      const { student, totalFee, paidAmount, dueDate, remarks } = req.body || {};
      if (!mongoose.isObjectIdOrHexString(student)) {
        return res.status(400).json({
          success: false,
          message: "Invalid student ID.",
        });
      }

      const numericTotalFee = Number(totalFee);
      const numericPaidAmount = Number(paidAmount);
      const totalFeeCents = Math.round(numericTotalFee * 100);
      const paidAmountCents = Math.round(numericPaidAmount * 100);
      const hasCentPrecision = (amount) =>
        Math.abs(amount * 100 - Math.round(amount * 100)) < 0.000001;
      const validDateOnly =
        typeof dueDate === "string" &&
        /^\d{4}-\d{2}-\d{2}$/.test(dueDate) &&
        !Number.isNaN(new Date(`${dueDate}T00:00:00.000Z`).getTime()) &&
        new Date(`${dueDate}T00:00:00.000Z`).toISOString().slice(0, 10) === dueDate;

      if (
        !Number.isFinite(numericTotalFee) ||
        !Number.isFinite(numericPaidAmount) ||
        totalFeeCents <= 0 ||
        paidAmountCents < 0 ||
        paidAmountCents > totalFeeCents ||
        !hasCentPrecision(numericTotalFee) ||
        !hasCentPrecision(numericPaidAmount) ||
        !validDateOnly ||
        typeof remarks !== "string"
      ) {
        return res.status(400).json({
          success: false,
          message: "Enter a valid student, fee, paid amount, due date, and remarks.",
        });
      }

      const fee = await Fee.findById(req.params.id);
      if (!fee) {
        return res.status(404).json({
          success: false,
          message: "Fee record not found.",
        });
      }

      const payments = Array.isArray(fee.payments) ? fee.payments : [];
      const paidInstallments = (fee.installments || []).filter(
        (installment) => installment.status === "paid"
      );
      const hasPaymentHistory = payments.length > 0 || paidInstallments.length > 0;
      const existingPaidCents = Math.round(Number(fee.paidAmount) * 100);
      const paymentHistoryCents = payments.reduce((sum, payment) => {
        const amount = Number(payment.amount);
        if (!Number.isFinite(amount) || amount < 0 || !hasCentPrecision(amount)) {
          return Number.NaN;
        }
        return sum + Math.round(amount * 100);
      }, 0);
      const paidInstallmentCents = paidInstallments.reduce((sum, installment) => {
        const amount = Number(installment.amount);
        if (!Number.isFinite(amount) || amount < 0 || !hasCentPrecision(amount)) {
          return Number.NaN;
        }
        return sum + Math.round(amount * 100);
      }, 0);

      if (
        !Number.isFinite(existingPaidCents) ||
        !Number.isFinite(paymentHistoryCents) ||
        !Number.isFinite(paidInstallmentCents) ||
        paymentHistoryCents > existingPaidCents ||
        paidInstallmentCents > existingPaidCents ||
        (payments.length > 0 &&
          paidInstallments.length > 0 &&
          paymentHistoryCents !== paidInstallmentCents)
      ) {
        return res.status(409).json({
          success: false,
          message: "Existing payment records do not match this fee balance. Reconcile the payment history before editing.",
        });
      }

      if (hasPaymentHistory && paidAmountCents !== existingPaidCents) {
        return res.status(409).json({
          success: false,
          message: "Paid amount cannot be changed while recorded payments exist. Record the payment or refund through the payment workflow instead.",
        });
      }

      const studentChanged = String(fee.student) !== String(student);
      if (
        studentChanged &&
        (hasPaymentHistory || existingPaidCents > 0)
      ) {
        return res.status(409).json({
          success: false,
          message: "Student cannot be changed after money has been recorded against this fee.",
        });
      }

      const studentExists = await Student.findById(student).select("_id");
      if (!studentExists) {
        return res.status(404).json({
          success: false,
          message: "Student not found.",
        });
      }

      const duplicateFee = await Fee.exists({
        student,
        _id: { $ne: fee._id },
      });
      if (duplicateFee) {
        return res.status(409).json({
          success: false,
          message: "This student already has another fee record.",
        });
      }

      const remainingCents = totalFeeCents - paidAmountCents;
      const unpaidInstallments = (fee.installments || []).filter(
        (installment) => installment.status !== "paid"
      );
      if (unpaidInstallments.length > 0) {
        const scheduledCents = unpaidInstallments.reduce(
          (sum, installment) => sum + Math.round(Number(installment.amount) * 100),
          0
        );
        if (scheduledCents !== remainingCents) {
          return res.status(409).json({
            success: false,
            message: "The edited remaining balance must match the existing unpaid installment schedule.",
          });
        }
      }

      const feeUpdate = {
        student,
        totalFee: totalFeeCents / 100,
        paidAmount: paidAmountCents / 100,
        remainingAmount: remainingCents / 100,
        dueDate: new Date(`${dueDate}T00:00:00.000Z`),
        remarks: remarks.trim(),
        status:
          remainingCents === 0
            ? "paid"
            : paidAmountCents > 0
            ? "partial"
            : "unpaid",
      };
      const updatedFee = await Fee.findOneAndUpdate(
        { _id: fee._id, updatedAt: fee.updatedAt },
        { $set: feeUpdate },
        { new: true, runValidators: true }
      );

      if (!updatedFee) {
        return res.status(409).json({
          success: false,
          message: "This fee record changed while you were editing it. Reload the fee list and try again.",
        });
      }

      return res.json({
        success: true,
        message: "Fee record updated successfully.",
        fee: updatedFee,
      });
    } catch (error) {
      console.error("Fee record update failed:", error.message);
      return res.status(500).json({
        success: false,
        message: "Unable to update fee record.",
      });
    }
  }
);

// Get all fee records (Admin)
router.get(
  "/",
  protect,
  authorize("admin"),
  async (req, res) => {
    try {
      const fees = await Fee.find()
        .populate("student", "name admissionNumber course")
        .sort({ createdAt: -1 });

      res.json({
        success: true,
        totalFees: fees.length,
        fees,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }
);

// Record an installment payment (Admin)
router.put(
  "/:id/pay-installment/:installmentId",
  protect,
  authorize("admin"),
  async (req, res) => {
    try {
      if (
        !mongoose.isObjectIdOrHexString(req.params.id) ||
        !mongoose.isObjectIdOrHexString(req.params.installmentId)
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid fee or installment ID.",
        });
      }

      const fee = await Fee.findById(req.params.id);

      if (!fee) {
        return res.status(404).json({
          success: false,
          message: "Fee record not found",
        });
      }

      const installment = fee.installments.id(
        req.params.installmentId
      );

      if (!installment) {
        return res.status(404).json({
          success: false,
          message: "Installment not found",
        });
      }

      if (installment.status === "paid") {
        return res.status(400).json({
          success: false,
          message: "Installment already paid",
        });
      }

      const installmentCents = Math.round(Number(installment.amount) * 100);
      const remainingCents = Math.round(Number(fee.remainingAmount) * 100);
      if (installmentCents > remainingCents) {
        return res.status(400).json({
          success: false,
          message: "Payment amount exceeds remaining fee",
        });
      }

      const paymentMethod = req.body.paymentMethod || "cash";

      if (!["cash", "bank", "online"].includes(paymentMethod)) {
        return res.status(400).json({
          success: false,
          message: "Invalid payment method",
        });
      }

      installment.status = "paid";
      installment.paidDate = new Date();

      const totalCents = Math.round(Number(fee.totalFee) * 100);
      const paidCents =
        Math.round(Number(fee.paidAmount) * 100) + installmentCents;
      fee.paidAmount = paidCents / 100;
      fee.remainingAmount = Math.max(0, totalCents - paidCents) / 100;

      fee.status =
        fee.remainingAmount <= 0 ? "paid" : "partial";

      // Generate receipt
      const receiptNumber = `MELCA-${Date.now()}`;

     if (!fee.payments) {
  fee.payments = [];
}

fee.payments.push({
  amount: installment.amount,
  receiptNumber,
  paymentDate: new Date(),
  paymentMethod,
});
      await fee.save();

      res.status(200).json({
        success: true,
        message: "Payment successful. Receipt generated.",
        receipt: {
          receiptNumber,
          amount: installment.amount,
          paymentMethod,
          paymentDate: new Date(),
        },
        fee,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }
);
// Get fee receipts
router.get(
  "/:id/receipts",
  protect,
  authorize("admin"),
  async (req, res) => {
    try {
      if (!mongoose.isObjectIdOrHexString(req.params.id)) {
        return res.status(400).json({
          success: false,
          message: "Invalid fee ID.",
        });
      }

      const fee = await Fee.findById(req.params.id).populate(
        "student",
        "name admissionNumber course"
      );

      if (!fee) {
        return res.status(404).json({
          success: false,
          message: "Fee record not found",
        });
      }

      res.status(200).json({
        success: true,
        totalReceipts: fee.payments.length,
        student: fee.student,
        receipts: fee.payments,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }
);

// Get pending fee dues
router.get(
  "/dues",
  protect,
  authorize("admin"),
  async (req, res) => {
    try {
      const fees = await Fee.find({
        remainingAmount: { $gt: 0 },
      }).populate("student", "name admissionNumber course");

      res.status(200).json({
        success: true,
        totalDues: fees.length,
        totalRemainingAmount: fees.reduce(
          (total, fee) => total + fee.remainingAmount,
          0
        ),
        fees,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }
);

// Get fee defaulters
router.get(
  "/defaulters",
  protect,
  authorize("admin"),
  async (req, res) => {
    try {
      const fees = await Fee.find({
        remainingAmount: { $gt: 0 },
        dueDate: { $lt: new Date() },
      }).populate(
        "student",
        "name admissionNumber course phone guardianPhone"
      );

      res.status(200).json({
        success: true,
        totalDefaulters: fees.length,
        totalOutstandingAmount: fees.reduce(
          (total, fee) => total + fee.remainingAmount,
          0
        ),
        defaulters: fees,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }
);
module.exports = router;