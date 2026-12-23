import mongoose, { type ConnectOptions } from "mongoose";
import { env, requireEnv } from "./env";

export const connectDB = async (uri?: string): Promise<typeof mongoose> => {
  if (mongoose.connection.readyState === 1) {
    return mongoose;
  }

  const mongoUri = uri ?? requireEnv("MONGO_URI");
  const options: ConnectOptions = env.DB_NAME ? { dbName: env.DB_NAME } : {};
  const connection = await mongoose.connect(mongoUri, options);
  console.log(`MongoDB connected successfully (db: ${connection.connection.name})`);
  return connection;
};

export const disconnectDB = async (): Promise<void> => {
  if (mongoose.connection.readyState === 0) {
    return;
  }

  await mongoose.disconnect();
  console.log("MongoDB disconnected successfully");
};
