const path = require("node:path");
const readline = require("node:readline");
const dns = require("node:dns");
const dotenv = require("dotenv");

dotenv.config({ path: path.resolve(__dirname, "..", ".env") });

dns.setServers(["8.8.8.8", "1.1.1.1"]);

const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const User = require("../models/User");

class ResetError extends Error {}

function formatSafeError(error) {
  const name = error && error.name ? error.name : "Error";
  const code = error && error.code ? ` (${error.code})` : "";
  let message = error && typeof error.message === "string"
    ? error.message
    : "Unknown error.";

  if (process.env.MONGO_URI) {
    message = message.split(process.env.MONGO_URI).join("[redacted MongoDB URI]");
  }
  message = message.replace(
    /mongodb(?:\+srv)?:\/\/[^\s"'`]+/gi,
    "[redacted MongoDB URI]"
  );
  message = message.replace(
    /(password|passwd|pwd)\s*[:=]\s*[^,\s;&]+/gi,
    "$1=[redacted]"
  );

  return `${name}${code}: ${message}`;
}

function readHidden(prompt) {
  return new Promise((resolve, reject) => {
    if (!process.stdin.isTTY || !process.stdout.isTTY) {
      reject(new ResetError("Run this script from an interactive terminal."));
      return;
    }

    const input = process.stdin;
    const output = process.stdout;
    let value = "";

    output.write(prompt);
    input.setRawMode(true);
    input.setEncoding("utf8");
    input.resume();

    const cleanup = () => {
      input.removeListener("data", onData);
      input.setRawMode(false);
      output.write("\n");
    };

    const onData = (chunk) => {
      for (const character of chunk) {
        if (character === "\u0003" || character === "\u0004") {
          cleanup();
          reject(new ResetError("Password reset cancelled."));
          return;
        }

        if (character === "\r" || character === "\n") {
          cleanup();
          resolve(value);
          return;
        }

        if (character === "\u007f" || character === "\b") {
          value = Array.from(value).slice(0, -1).join("");
        } else if (character >= " ") {
          value += character;
        }
      }
    };

    input.on("data", onData);
  });
}

async function askForEmail() {
  const prompt = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  try {
    const answer = await new Promise((resolve, reject) => {
      prompt.once("error", reject);
      prompt.question("Registered Admin email: ", resolve);
    });
    return answer.trim().toLowerCase();
  } finally {
    prompt.close();
  }
}

async function main() {
  if (!process.env.MONGO_URI) {
    throw new ResetError("MONGO_URI is not configured in server/.env.");
  }

  let newPassword = "";
  let passwordConfirmation = "";
  let connected = false;

  try {
    await mongoose.connect(process.env.MONGO_URI);
    connected = true;

    const email = await askForEmail();
    if (!email) throw new ResetError("An Admin email is required.");

    const matchingAdmins = await User.find({ email, role: "admin" })
      .select("_id email role")
      .limit(2)
      .lean();

    if (matchingAdmins.length !== 1) {
      throw new ResetError(
        matchingAdmins.length === 0
          ? "No existing Admin account was found for that email. No changes were made."
          : "Multiple Admin accounts matched that email. No changes were made."
      );
    }

    const admin = matchingAdmins[0];
    console.log("Existing Admin account found. No account will be created or deleted.");

    newPassword = await readHidden("New password (input hidden): ");
    passwordConfirmation = await readHidden("Confirm new password (input hidden): ");

    if (newPassword !== passwordConfirmation) {
      throw new ResetError("The passwords did not match. No changes were made.");
    }

    const passwordLength = Array.from(newPassword).length;
    const passwordBytes = Buffer.byteLength(newPassword, "utf8");
    if (passwordLength < 12 || passwordBytes > 72) {
      throw new ResetError(
        "Use a password of at least 12 characters and no more than 72 UTF-8 bytes."
      );
    }

    const salt = await bcrypt.genSalt(12);
    const passwordHash = await bcrypt.hash(newPassword, salt);
    const result = await User.collection.updateOne(
      { _id: admin._id, email: admin.email, role: "admin" },
      { $set: { password: passwordHash } }
    );

    if (result.matchedCount !== 1 || result.modifiedCount !== 1) {
      throw new ResetError("The Admin password was not updated. No other fields were changed.");
    }

    const updatedAdmin = await User.findOne({
      _id: admin._id,
      email: admin.email,
      role: "admin",
    }).select("+password");

    if (
      !updatedAdmin ||
      updatedAdmin.email !== admin.email ||
      updatedAdmin.role !== "admin" ||
      !(await updatedAdmin.comparePassword(newPassword))
    ) {
      throw new ResetError("Password hash verification failed. Do not use the new password yet.");
    }

    console.log("Admin password hash updated and verified. Email and role remain unchanged.");
  } finally {
    newPassword = "";
    passwordConfirmation = "";
    if (connected) await mongoose.disconnect();
  }
}

main().catch((error) => {
  if (error instanceof ResetError) {
    console.error(error.message);
  } else {
    console.error(`Password reset failed: ${formatSafeError(error)}`);
  }
  process.exitCode = 1;
});
