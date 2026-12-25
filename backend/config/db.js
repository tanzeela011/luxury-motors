import mongoose from "mongoose";

/**
 * Connects the backend server to MongoDB using Mongoose.
 * The connection URI is loaded from the MONGO_URI environment variable.
 */
export async function connectDB() {
  const mongoUri = process.env.MONGO_URI;

  if (!mongoUri) {
    throw new Error("MONGO_URI is missing. Please configure it in backend/.env");
  }

  const conn = await mongoose.connect(mongoUri);
  console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
  return conn;
}
