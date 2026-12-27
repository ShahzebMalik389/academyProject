const assert = require("node:assert/strict");
const test = require("node:test");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const User = require("../models/User");
const { protect } = require("./authMiddleware");

test("requires forced password changes before allowing protected APIs", async () => {
  const previousSecret = process.env.JWT_SECRET;
  const originalFindById = User.findById;
  const secret = "test-only-jwt-secret-long-enough-for-validation";
  const id = new mongoose.Types.ObjectId().toString();
  process.env.JWT_SECRET = secret;
  User.findById = async () => ({
    _id: id,
    role: "student",
    email: "student@example.test",
    isActive: true,
    mustChangePassword: true,
  });

  const authenticate = async (baseUrl, path) => {
    let nextCalled = false;
    const response = {
      statusCode: 200,
      body: undefined,
      status(statusCode) {
        this.statusCode = statusCode;
        return this;
      },
      json(body) {
        this.body = body;
        return this;
      },
    };
    await protect(
      {
        headers: {
          authorization: `Bearer ${jwt.sign({ id }, secret, { algorithm: "HS256" })}`,
        },
        baseUrl,
        path,
      },
      response,
      () => {
        nextCalled = true;
      }
    );
    return { response, nextCalled };
  };

  try {
    const privateRequest = await authenticate("/api/students", "/me");
    assert.equal(privateRequest.response.statusCode, 403);
    assert.equal(privateRequest.response.body.code, "PASSWORD_CHANGE_REQUIRED");
    assert.equal(privateRequest.nextCalled, false);

    const authProfileRequest = await authenticate("/api/auth", "/me");
    assert.equal(authProfileRequest.response.statusCode, 200);
    assert.equal(authProfileRequest.nextCalled, true);

    const changePasswordRequest = await authenticate("/api/auth", "/change-password");
    assert.equal(changePasswordRequest.response.statusCode, 200);
    assert.equal(changePasswordRequest.nextCalled, true);
  } finally {
    User.findById = originalFindById;
    if (previousSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previousSecret;
  }
});
