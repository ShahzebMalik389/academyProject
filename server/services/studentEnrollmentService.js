const Student = require("../models/Student");
const Teacher = require("../models/Teacher");
const User = require("../models/User");

const isValidInitialPassword = (password) =>
  typeof password === "string" &&
  Array.from(password).length >= 12 &&
  Buffer.byteLength(password, "utf8") <= 72;

const enrollStudentWithAccount = async (
  studentData,
  initialPassword,
  session,
  options = {}
) => {
  const email = String(studentData.email || "").trim().toLowerCase();
  if (!isValidInitialPassword(initialPassword)) {
    const error = new Error("A secure temporary password could not be accepted.");
    error.status = 400;
    throw error;
  }

  const [existingStudent, existingTeacher, existingUser] = await Promise.all([
    Student.exists({ email }).session(session),
    Teacher.exists({ email }).session(session),
    User.exists({ email }).session(session),
  ]);
  if (existingStudent || existingTeacher || existingUser) {
    const error = new Error("An academy record or account with this email already exists.");
    error.status = 409;
    throw error;
  }

  const [student] = await Student.create([studentData], { session });
  await User.create(
    [
      {
        name: student.name,
        email,
        password: initialPassword,
        role: "student",
        isActive: student.status === "active",
        mustChangePassword: options.mustChangePassword === true,
      },
    ],
    { session }
  );
  return student;
};

module.exports = { enrollStudentWithAccount };
