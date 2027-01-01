const mongoose = require("mongoose");

const cacheKey = "__melcaMongooseConnection";
const cache =
  globalThis[cacheKey] ||
  (globalThis[cacheKey] = {
    promise: null,
  });

const getSafeConnectionErrorDetails = (error) => {
  const details = {};
  for (const field of ["name", "code", "syscall", "address", "port"]) {
    const value = error?.[field];
    if (typeof value === "string" || typeof value === "number") {
      details[field] = value;
    }
  }
  return details;
};

const connectToDatabase = async () => {
  const mongoUri = process.env.MONGO_URI?.trim();
  if (!mongoUri) {
    throw new Error("MONGO_URI is required.");
  }

  if (mongoose.connection.readyState === 1) return mongoose;
  if (mongoose.connection.readyState === 2 && cache.promise) {
    return cache.promise;
  }

  cache.promise = mongoose
    .connect(mongoUri, {
      maxPoolSize: 10,
      minPoolSize: 0,
      serverSelectionTimeoutMS: 10000,
    })
    .then(() => mongoose)
    .catch((error) => {
      cache.promise = null;
      throw error;
    });

  return cache.promise;
};

module.exports = { connectToDatabase, getSafeConnectionErrorDetails };
