const mongoose = require("mongoose");
const Teacher = require("../models/Teacher");
const Student = require("../models/Student");
const User = require("../models/User");

const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

const isValidTemporaryPassword = (password) =>
  typeof password === "string" &&
  Array.from(password).length >= 12 &&
  Buffer.byteLength(password, "utf8") <= 72;

const parseJoiningDate = (value) => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value
    ? null
    : date;
};

const createTeacherAndAccount = async (input = {}) => {
  const name = typeof input.name === "string" ? input.name.trim() : "";
  const email =
    typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  const requestedEmployeeId =
    input.employeeId === undefined
      ? ""
      : typeof input.employeeId === "string"
      ? input.employeeId.trim()
      : null;
  const phone = typeof input.phone === "string" ? input.phone.trim() : "";
  const qualification =
    typeof input.qualification === "string" ? input.qualification.trim() : "";
  const subject = typeof input.subject === "string" ? input.subject.trim() : "";
  let assignedCourse =
    typeof input.assignedCourse === "string" ? input.assignedCourse.trim() : "";
  const address = typeof input.address === "string" ? input.address.trim() : "";
  const status = input.status === undefined ? "active" : input.status;
  const joiningDate = parseJoiningDate(input.joiningDate);
  const temporaryPassword = input.initialPassword || input.password;

  if (!name || !email || !phone || !qualification || !subject || !joiningDate) {
    const error = new Error(
      "Name, valid email, phone, qualification, subject, and joining date are required."
    );
    error.status = 400;
    throw error;
  }
  if (requestedEmployeeId === null) {
    const error = new Error("Employee ID must be text.");
    error.status = 400;
    throw error;
  }
  if (requestedEmployeeId.length > 60) {
    const error = new Error("Employee ID must be 60 characters or fewer.");
    error.status = 400;
    throw error;
  }
  if (!isValidEmail(email)) {
    const error = new Error("Enter a valid teacher email address.");
    error.status = 400;
    throw error;
  }
  if (!isValidTemporaryPassword(temporaryPassword)) {
    const error = new Error("A secure temporary password could not be accepted.");
    error.status = 400;
    throw error;
  }
  if (!["active", "inactive"].includes(status)) {
    const error = new Error("Select a valid teacher account status.");
    error.status = 400;
    throw error;
  }
  if (
    name.length > 120 ||
    phone.length > 40 ||
    qualification.length > 160 ||
    subject.length > 160 ||
    assignedCourse.length > 120 ||
    address.length > 500
  ) {
    const error = new Error("One or more teacher fields exceed the allowed length.");
    error.status = 400;
    throw error;
  }

  if (assignedCourse) {
    const courses = await Student.distinct("course");
    const canonicalCourse = courses.find(
      (course) =>
        typeof course === "string" &&
        course.trim().toLowerCase() === assignedCourse.toLowerCase()
    );
    if (!canonicalCourse) {
      const error = new Error(
        "Assigned course must match a course in the student enrollment records."
      );
      error.status = 400;
      throw error;
    }
    assignedCourse = canonicalCourse.trim();
  }

  const session = await mongoose.startSession();
  let teacher;
  try {
    await session.withTransaction(async () => {
      const existingTeacher = await Teacher.exists({ email }).session(session);
      const existingStudent = await Student.exists({ email }).session(session);
      const existingUser = await User.exists({ email }).session(session);
      if (existingTeacher || existingStudent || existingUser) {
        const error = new Error(
          "This email is already used by a teacher, student, or login account."
        );
        error.status = 409;
        throw error;
      }

      let userId;
      let employeeId = requestedEmployeeId;
      if (employeeId) {
        if (await Teacher.exists({ employeeId }).session(session)) {
          const error = new Error(
            "Employee ID is already in use. Enter a different ID or leave it blank to generate one."
          );
          error.status = 409;
          throw error;
        }
        userId = new mongoose.Types.ObjectId();
      } else {
        do {
          userId = new mongoose.Types.ObjectId();
          employeeId = `T-${userId.toString().toUpperCase()}`;
        } while (await Teacher.exists({ employeeId }).session(session));
      }

      const [user] = await User.create(
        [
          {
            _id: userId,
            name,
            email,
            password: temporaryPassword,
            role: "teacher",
            isActive: status === "active",
          },
        ],
        { session }
      );
      const [createdTeacher] = await Teacher.create(
        [
          {
            user: user._id,
            employeeId,
            name,
            email,
            phone,
            qualification,
            subject,
            assignedCourse,
            joiningDate,
            address,
            status,
          },
        ],
        { session }
      );
      teacher = createdTeacher;
    });
    return teacher;
  } catch (error) {
    if (error.code === 11000) {
      error.status = 409;
      if (error.keyPattern?.employeeId || error.keyValue?.employeeId) {
        error.message =
          "Employee ID is already in use. Enter a different ID or leave it blank to generate one.";
      }
    }
    throw error;
  } finally {
    await session.endSession();
  }
};

const createTeacherLoginForProfile = async (teacherId, temporaryPassword) => {
  if (!mongoose.isObjectIdOrHexString(teacherId)) {
    const error = new Error("Invalid teacher ID.");
    error.status = 400;
    throw error;
  }
  if (!isValidTemporaryPassword(temporaryPassword)) {
    const error = new Error("A secure temporary password could not be accepted.");
    error.status = 400;
    throw error;
  }

  const session = await mongoose.startSession();
  let teacher;
  let alreadyLinked = false;
  try {
    await session.withTransaction(async () => {
      teacher = await Teacher.findById(teacherId).session(session);
      if (!teacher) {
        const error = new Error("Teacher not found.");
        error.status = 404;
        throw error;
      }

      const email = teacher.email.trim().toLowerCase();
      const matchingAccount = await User.findOne({
        email,
        role: "teacher",
      }).session(session);
      if (matchingAccount) {
        if (!teacher.user) {
          teacher.user = matchingAccount._id;
          await teacher.save({ session });
        }
        alreadyLinked = true;
        return;
      }

      if (await User.exists({ email }).session(session)) {
        const error = new Error("This email is already used by another login account.");
        error.status = 409;
        throw error;
      }
      if (await Student.exists({ email }).session(session)) {
        const error = new Error("This email is already linked to a student record.");
        error.status = 409;
        throw error;
      }

      const [user] = await User.create(
        [
          {
            name: teacher.name,
            email,
            password: temporaryPassword,
            role: "teacher",
            isActive: teacher.status === "active",
          },
        ],
        { session }
      );
      teacher.user = user._id;
      await teacher.save({ session });
    });
    return { teacher, alreadyLinked };
  } catch (error) {
    if (error.code === 11000) error.status = 409;
    throw error;
  } finally {
    await session.endSession();
  }
};

module.exports = {
  createTeacherAndAccount,
  createTeacherLoginForProfile,
  isValidTemporaryPassword,
  isValidEmail,
};
