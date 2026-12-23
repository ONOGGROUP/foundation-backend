import mongoose from "mongoose";
import { connectDB, disconnectDB } from "../config/db";
import { env } from "../config/env";

const DEFAULT_MONGO_URI = "mongodb://127.0.0.1:27017/foundation_db";

const testMongo = async (): Promise<void> => {
  try {
    const uri = env.MONGO_URI || DEFAULT_MONGO_URI;
    await connectDB(uri);

    const db = mongoose.connection.db;
    if (!db) {
      throw new Error("MongoDB database handle is unavailable");
    }

    const result = await db.admin().ping();
    console.log("MongoDB Ping:", result);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("MongoDB Error:", message);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
};

void testMongo();
