const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });

require("node:dns").setServers(["1.1.1.1", "1.0.0.1"]);

const app = require("./server");
const {
  connectToDatabase,
  getSafeConnectionErrorDetails,
} = require("./services/database");

const port = process.env.PORT || 5000;

connectToDatabase()
  .then(() => {
    app.listen(port, () => {
      console.log(`MELCA Server running on port ${port}`);
    });
  })
  .catch((error) => {
    console.error(
      "Backend startup failed: MongoDB connection error",
      getSafeConnectionErrorDetails(error)
    );
    process.exitCode = 1;
  });
