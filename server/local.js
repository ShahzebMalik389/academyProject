const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });

const app = require("./server");
const { connectToDatabase } = require("./services/database");

const port = process.env.PORT || 5000;

connectToDatabase()
  .then(() => {
    app.listen(port, () => {
      console.log(`MELCA Server running on port ${port}`);
    });
  })
  .catch((error) => {
    console.error(
      "Backend startup failed:",
      error.name || "Error",
      error.code || "no code"
    );
    process.exitCode = 1;
  });
