import mongoose from "mongoose";
import { requireEnv } from "./env";

export const connectDB = async (uri?: string): Promise<typeof mongoose> => {
  if (mongoose.connection.readyState === 1) {
    return mongoose;
  }

  const mongoUri = uri ?? requireEnv("MONGO_URI");
  const connection = await mongoose.connect(mongoUri);
  console.log("MongoDB connected successfully");
  return connection;
};

export const disconnectDB = async (): Promise<void> => {
  if (mongoose.connection.readyState === 0) {
    return;
  }

  await mongoose.disconnect();
  console.log("MongoDB disconnected successfully");
};
