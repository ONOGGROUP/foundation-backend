
import express from "express";
import cors from "cors";
import mongoose from "mongoose";

import { DB_NAME, MONGO_URI, PORT } from "./config/envConfig";
import routes from "./routes/authRoutes";
import donorRoutes from "./routes/donorRoutes";

const app = express();

// Middleware
app.use(express.json({ limit: "10gb" }));
app.use(
  express.urlencoded({
    limit: "10gb",
    extended: true,
  })
);

app.use(
  cors({
    origin: "*",
    methods: ["GET", "POST"],
  })
);

app.use(express.static("public"));

// Health check
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Backend is working",
  });
});

// Donor API
app.use("/api", donorRoutes);

// Auth API
app.use("/", routes);

// Start Server
const startServer = async (): Promise<void> => {
  try {
    if (!MONGO_URI) {
      throw new Error("MONGO_URI is not configured");
    }

    await mongoose.connect(MONGO_URI, {
      dbName: DB_NAME,
    });

    console.log("MongoDB Connected Successfully");

    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Server Started at PORT: ${PORT}`);
    //   console.log("Donor API Registered: POST /api/donors");
    //   console.log("Donor API Registered: GET /api/donors");
    });

  } catch (error) {
    console.error("MongoDB Connection Error:", error);
    process.exit(1);
  }
};

void startServer();
