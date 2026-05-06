import mongoose from "mongoose";

/**
 * Connects to MongoDB Atlas using the MONGODB_URI environment variable.
 * Exits the process if the connection fails.
 */
const connectDB = async () => {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    console.error("Error: MONGODB_URI is not defined in your environment variables.");
    console.error("Copy .env.example to .env and fill in your MongoDB connection string.");
    process.exit(1);
  }

  try {
    const conn = await mongoose.connect(uri, {
      // These options silence deprecation warnings in older versions of Mongoose.
      // Mongoose 8+ sets these automatically — safe to leave them in.
      serverSelectionTimeoutMS: 5000, // fail fast if Atlas is unreachable
    });

    console.log(`MongoDB connected: ${conn.connection.host}`);
  } catch (error) {
    console.error("MongoDB connection error:", error.message);
    process.exit(1);
  }

  // Log warnings if the connection is dropped at runtime
  mongoose.connection.on("disconnected", () => {
    console.warn("MongoDB disconnected. Attempting to reconnect...");
  });

  mongoose.connection.on("reconnected", () => {
    console.log("MongoDB reconnected.");
  });

  mongoose.connection.on("error", (err) => {
    console.error("MongoDB runtime error:", err.message);
  });
};

export default connectDB;
