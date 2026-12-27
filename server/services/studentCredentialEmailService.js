const nodemailer = require("nodemailer");

const escapeHtml = (value) =>
  String(value).replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });

const getEmailConfiguration = () => {
  const user = process.env.EMAIL_USER?.trim();
  const password = process.env.EMAIL_PASS?.replace(/\s/g, "");
  const loginUrl = process.env.LOGIN_URL?.trim();

  if (!user || !password || !loginUrl) {
    const error = new Error("Gmail delivery is not configured.");
    error.code = "EMAIL_NOT_CONFIGURED";
    throw error;
  }

  let parsedLoginUrl;
  try {
    parsedLoginUrl = new URL(loginUrl);
  } catch {
    const error = new Error("The login page URL is invalid.");
    error.code = "INVALID_LOGIN_URL";
    throw error;
  }

  if (
    !["http:", "https:"].includes(parsedLoginUrl.protocol) ||
    parsedLoginUrl.username ||
    parsedLoginUrl.password ||
    (parsedLoginUrl.protocol === "http:" &&
      !["localhost", "127.0.0.1", "[::1]"].includes(parsedLoginUrl.hostname))
  ) {
    const error = new Error("The login page URL is invalid.");
    error.code = "INVALID_LOGIN_URL";
    throw error;
  }

  return { user, password, loginUrl: parsedLoginUrl.toString() };
};

const sendStudentWelcomeEmail = async ({
  studentName,
  admissionNumber,
  email,
  temporaryPassword,
}) => {
  const configuration = getEmailConfiguration();
  const safeName = escapeHtml(studentName);
  const safeAdmissionNumber = escapeHtml(admissionNumber);
  const safeEmail = escapeHtml(email);
  const safePassword = escapeHtml(temporaryPassword);
  const safeLoginUrl = escapeHtml(configuration.loginUrl);
  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: configuration.user,
      pass: configuration.password,
    },
  });

  const info = await transporter.sendMail({
    from: `"MELCA Academy" <${configuration.user}>`,
    to: email,
    subject: "Welcome to MELCA Academy – Your Student Login Details",
    text: [
      `Welcome to MELCA Academy, ${studentName}.`,
      `Admission Number: ${admissionNumber}`,
      `Login Email: ${email}`,
      `Temporary Password: ${temporaryPassword}`,
      `Login page: ${configuration.loginUrl}`,
      "Change your temporary password immediately after your first login.",
    ].join("\n\n"),
    html: `
      <div style="font-family:Arial,sans-serif;line-height:1.6;color:#1e293b;max-width:600px;margin:auto">
        <h1 style="color:#1d4ed8">Welcome to MELCA Academy</h1>
        <p>Dear ${safeName}, your student account is ready.</p>
        <p><strong>Admission Number:</strong> ${safeAdmissionNumber}<br>
        <strong>Login Email:</strong> ${safeEmail}<br>
        <strong>Temporary Password:</strong> ${safePassword}</p>
        <p><a href="${safeLoginUrl}" style="display:inline-block;background:#1d4ed8;color:#fff;padding:12px 20px;text-decoration:none;border-radius:8px">Open Student Login</a></p>
        <p>For your security, change your temporary password immediately after your first login.</p>
        <p>MELCA Academy</p>
      </div>
    `,
  });

  const acceptedRecipients = Array.isArray(info.accepted)
    ? info.accepted.map((recipient) => String(recipient).toLowerCase())
    : [];
  if (!acceptedRecipients.includes(email.trim().toLowerCase())) {
    const error = new Error("Gmail did not accept the applicant's address.");
    error.code = "RECIPIENT_NOT_ACCEPTED";
    throw error;
  }
};

module.exports = { sendStudentWelcomeEmail };
