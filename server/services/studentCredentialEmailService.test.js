const assert = require("node:assert/strict");
const test = require("node:test");
const nodemailer = require("nodemailer");
const { sendStudentWelcomeEmail } = require("./studentCredentialEmailService");

const originalCreateTransport = nodemailer.createTransport;

test("sends the welcome message to the supplied applicant and escapes HTML", async () => {
  const previousEnvironment = {
    user: process.env.EMAIL_USER,
    password: process.env.EMAIL_PASS,
    loginUrl: process.env.LOGIN_URL,
  };
  let sentMessage;
  process.env.EMAIL_USER = "academy@example.test";
  process.env.EMAIL_PASS = "not-a-real-password";
  process.env.LOGIN_URL = "https://academy.example.test/login?next=student";
  nodemailer.createTransport = () => ({
    sendMail: async (message) => {
      sentMessage = message;
      return { accepted: [message.to] };
    },
  });

  try {
    await sendStudentWelcomeEmail({
      studentName: "<Student>",
      admissionNumber: "MELCA-TEST-1",
      email: "applicant@example.test",
      temporaryPassword: "<temporary>",
    });
    assert.equal(sentMessage.to, "applicant@example.test");
    assert.equal(
      sentMessage.subject,
      "Welcome to MELCA Academy – Your Student Login Details"
    );
    assert.match(sentMessage.html, /&lt;Student&gt;/);
    assert.match(sentMessage.html, /&lt;temporary&gt;/);
    assert.match(sentMessage.text, /Change your temporary password/);
  } finally {
    nodemailer.createTransport = originalCreateTransport;
    for (const [key, value] of Object.entries({
      EMAIL_USER: previousEnvironment.user,
      EMAIL_PASS: previousEnvironment.password,
      LOGIN_URL: previousEnvironment.loginUrl,
    })) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});

test("does not report success when Gmail rejects the recipient", async () => {
  const previousEnvironment = {
    user: process.env.EMAIL_USER,
    password: process.env.EMAIL_PASS,
    loginUrl: process.env.LOGIN_URL,
  };
  process.env.EMAIL_USER = "academy@example.test";
  process.env.EMAIL_PASS = "not-a-real-password";
  process.env.LOGIN_URL = "https://academy.example.test/login";
  nodemailer.createTransport = () => ({
    sendMail: async () => ({ accepted: [], rejected: ["applicant@example.test"] }),
  });

  try {
    await assert.rejects(
      sendStudentWelcomeEmail({
        studentName: "Student",
        admissionNumber: "MELCA-TEST-2",
        email: "applicant@example.test",
        temporaryPassword: "temporary-password",
      }),
      { code: "RECIPIENT_NOT_ACCEPTED" }
    );
  } finally {
    nodemailer.createTransport = originalCreateTransport;
    for (const [key, value] of Object.entries({
      EMAIL_USER: previousEnvironment.user,
      EMAIL_PASS: previousEnvironment.password,
      LOGIN_URL: previousEnvironment.loginUrl,
    })) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});

test("fails explicitly when Gmail delivery is not configured", async () => {
  const previousEnvironment = {
    user: process.env.EMAIL_USER,
    password: process.env.EMAIL_PASS,
    loginUrl: process.env.LOGIN_URL,
  };
  delete process.env.EMAIL_USER;
  delete process.env.EMAIL_PASS;
  delete process.env.LOGIN_URL;

  try {
    await assert.rejects(
      sendStudentWelcomeEmail({
        studentName: "Student",
        admissionNumber: "MELCA-TEST-3",
        email: "applicant@example.test",
        temporaryPassword: "temporary-password",
      }),
      { code: "EMAIL_NOT_CONFIGURED" }
    );
  } finally {
    for (const [key, value] of Object.entries({
      EMAIL_USER: previousEnvironment.user,
      EMAIL_PASS: previousEnvironment.password,
      LOGIN_URL: previousEnvironment.loginUrl,
    })) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});
