const assert = require("node:assert/strict");
const test = require("node:test");
const express = require("express");
const mongoose = require("mongoose");

const Admission = require("../models/Admission");
const Student = require("../models/Student");
const Teacher = require("../models/Teacher");
const User = require("../models/User");
const authMiddleware = require("../middleware/authMiddleware");
const credentialEmailService = require("../services/studentCredentialEmailService");

const originalMethods = {
  protect: authMiddleware.protect,
  authorize: authMiddleware.authorize,
  sendStudentWelcomeEmail: credentialEmailService.sendStudentWelcomeEmail,
  admissionFindById: Admission.findById,
  admissionFindByIdAndUpdate: Admission.findByIdAndUpdate,
  studentExists: Student.exists,
  studentCreate: Student.create,
  teacherExists: Teacher.exists,
  userExists: User.exists,
  userCreate: User.create,
  startSession: mongoose.startSession,
};

const state = {};
const admissionId = new mongoose.Types.ObjectId().toString();

const makeAdmission = (status = "pending", student = null) => ({
  _id: new mongoose.Types.ObjectId(admissionId),
  firstName: "Test",
  lastName: "Applicant",
  email: "applicant@example.test",
  phone: "555-0100",
  course: "Test Course",
  status,
  student,
  async save() {
    state.savedAdmission = {
      status: this.status,
      student: this.student,
      credentialEmailStatus: this.credentialEmailStatus,
    };
  },
});

const queryWithSession = (value) => ({
  session: async () => value,
});

const resetState = (status = "pending", student = null) => {
  Object.keys(state).forEach((key) => delete state[key]);
  state.admission = makeAdmission(status, student);
  state.createdStudents = [];
  state.createdUsers = [];
  state.failEmail = false;
  state.transactionError = null;
};

authMiddleware.protect = (req, res, next) => next();
authMiddleware.authorize = () => (req, res, next) => next();
credentialEmailService.sendStudentWelcomeEmail = async (message) => {
  state.emailMessage = message;
  if (state.failEmail) {
    const error = new Error("Email provider unavailable.");
    error.code = "EMAIL_UNAVAILABLE";
    throw error;
  }
};
Admission.findById = () => queryWithSession(state.admission);
Admission.findByIdAndUpdate = async (_id, update) => {
  state.emailStatusUpdate = update.$set;
};
Student.exists = () => queryWithSession(false);
Student.create = async ([studentData]) => {
  const student = {
    ...studentData,
    _id: new mongoose.Types.ObjectId(),
  };
  state.createdStudents.push(student);
  return [student];
};
Teacher.exists = () => queryWithSession(false);
User.exists = () => queryWithSession(false);
User.create = async ([userData]) => {
  const user = { ...userData, _id: new mongoose.Types.ObjectId() };
  state.createdUsers.push(user);
  return [user];
};
mongoose.startSession = async () => ({
  withTransaction: async (callback) => {
    if (state.transactionError) throw state.transactionError;
    return callback();
  },
  endSession: async () => {},
});

const router = require("./admissionRoutes");
const app = express();
app.use(express.json());
app.use("/api/admissions", router);

let server;
let baseUrl;

test.before(async () => {
  server = app.listen(0, "127.0.0.1");
  await new Promise((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

test.after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
  authMiddleware.protect = originalMethods.protect;
  authMiddleware.authorize = originalMethods.authorize;
  credentialEmailService.sendStudentWelcomeEmail =
    originalMethods.sendStudentWelcomeEmail;
  Admission.findById = originalMethods.admissionFindById;
  Admission.findByIdAndUpdate = originalMethods.admissionFindByIdAndUpdate;
  Student.exists = originalMethods.studentExists;
  Student.create = originalMethods.studentCreate;
  Teacher.exists = originalMethods.teacherExists;
  User.exists = originalMethods.userExists;
  User.create = originalMethods.userCreate;
  mongoose.startSession = originalMethods.startSession;
});

test.beforeEach(() => resetState());

const approve = (body = { guardianName: "Guardian", guardianPhone: "555-0101" }) =>
  fetch(`${baseUrl}/api/admissions/${admissionId}/approve`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

test("approval atomically creates the student and linked student account", async () => {
  const response = await approve();
  const data = await response.json();

  assert.equal(response.status, 200);
  assert.equal(state.createdStudents.length, 1);
  assert.equal(state.createdUsers.length, 1);
  assert.equal(state.createdUsers[0].role, "student");
  assert.equal(state.createdUsers[0].email, state.createdStudents[0].email);
  assert.equal(state.createdUsers[0].mustChangePassword, true);
  assert.equal(state.savedAdmission.status, "approved");
  assert.equal(
    String(state.savedAdmission.student),
    String(state.createdStudents[0]._id)
  );
  assert.equal(data.student._id, String(state.createdStudents[0]._id));
  assert.equal(data.emailSent, true);
  assert.equal(state.emailMessage.email, data.student.email);
  assert.equal(JSON.stringify(data).includes(state.emailMessage.temporaryPassword), false);
});

test("an approved application without a student can complete enrollment", async () => {
  resetState("approved");

  const response = await approve();
  const data = await response.json();

  assert.equal(response.status, 200);
  assert.equal(data.success, true);
  assert.equal(state.createdStudents.length, 1);
  assert.equal(state.savedAdmission.status, "approved");
  assert.equal(
    String(state.savedAdmission.student),
    String(state.createdStudents[0]._id)
  );
});

test("a previously enrolled application cannot create a duplicate account", async () => {
  const existingStudentId = new mongoose.Types.ObjectId();
  resetState("approved", existingStudentId);

  const response = await approve();
  const data = await response.json();

  assert.equal(response.status, 409);
  assert.equal(data.success, false);
  assert.equal(state.createdStudents.length, 0);
  assert.equal(state.createdUsers.length, 0);
});

test("status-only approval cannot bypass student enrollment", async () => {
  const response = await fetch(`${baseUrl}/api/admissions/${admissionId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status: "approved" }),
  });
  const data = await response.json();

  assert.equal(response.status, 400);
  assert.equal(data.success, false);
  assert.match(data.message, /Use approval to enroll a student/);
  assert.equal(state.createdStudents.length, 0);
  assert.equal(state.createdUsers.length, 0);
});

test("transaction errors do not create records or report enrollment success", async () => {
  resetState();
  state.transactionError = new Error(
    "Transaction numbers are only allowed on a replica set member or mongos"
  );

  const response = await approve();
  const data = await response.json();

  assert.equal(response.status, 503);
  assert.equal(data.success, false);
  assert.match(data.message, /requires MongoDB transactions/);
  assert.equal(state.createdStudents.length, 0);
  assert.equal(state.createdUsers.length, 0);
});

test("email failure keeps the enrolled account and exposes a retryable status", async () => {
  resetState();
  state.failEmail = true;

  const response = await approve();
  const data = await response.json();

  assert.equal(response.status, 200);
  assert.equal(data.success, true);
  assert.equal(data.emailSent, false);
  assert.equal(state.createdStudents.length, 1);
  assert.equal(state.createdUsers.length, 1);
  assert.equal(state.emailStatusUpdate.credentialEmailStatus, "failed");
  assert.equal(JSON.stringify(data).includes(state.emailMessage.temporaryPassword), false);
});

test("approval rejects missing guardian details before opening a transaction", async () => {
  const response = await approve({ guardianName: "", guardianPhone: "" });
  const data = await response.json();

  assert.equal(response.status, 400);
  assert.equal(data.success, false);
  assert.equal(state.createdStudents.length, 0);
  assert.equal(state.createdUsers.length, 0);
});
