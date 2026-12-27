const assert = require("node:assert/strict");
const test = require("node:test");
const database = require("./services/database");

test("Express app exports a serverless-compatible JSON handler", async () => {
  const originalConnect = database.connectToDatabase;
  const previousEnvironment = {
    nodeEnv: process.env.NODE_ENV,
    mongoUri: process.env.MONGO_URI,
    jwtSecret: process.env.JWT_SECRET,
  };
  process.env.NODE_ENV = "development";
  process.env.MONGO_URI = "mongodb://127.0.0.1:27017/melca-test";
  process.env.JWT_SECRET = "test-only-jwt-secret-long-enough-for-validation";
  database.connectToDatabase = async () => undefined;

  let server;
  try {
    const app = require("./server");
    server = app.listen(0, "127.0.0.1");
    await new Promise((resolve, reject) => {
      server.once("listening", resolve);
      server.once("error", reject);
    });

    const address = server.address();
    const baseUrl = `http://127.0.0.1:${address.port}`;

    const healthResponse = await fetch(`${baseUrl}/healthz`);
    assert.equal(healthResponse.status, 200);
    assert.deepEqual(await healthResponse.json(), {
      success: true,
      status: "ok",
    });

    const malformedJsonResponse = await fetch(`${baseUrl}/api/admissions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{invalid",
    });
    assert.equal(malformedJsonResponse.status, 400);
    assert.equal(
      (await malformedJsonResponse.json()).message,
      "Request body must contain valid JSON."
    );

    const preflightResponse = await fetch(`${baseUrl}/api/auth/login`, {
      method: "OPTIONS",
      headers: {
        Origin: "http://localhost:5173",
        "Access-Control-Request-Method": "POST",
      },
    });
    assert.equal(preflightResponse.status, 204);
    assert.equal(
      preflightResponse.headers.get("access-control-allow-origin"),
      "http://localhost:5173"
    );
  } finally {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    database.connectToDatabase = originalConnect;
    for (const [key, value] of Object.entries({
      NODE_ENV: previousEnvironment.nodeEnv,
      MONGO_URI: previousEnvironment.mongoUri,
      JWT_SECRET: previousEnvironment.jwtSecret,
    })) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});
