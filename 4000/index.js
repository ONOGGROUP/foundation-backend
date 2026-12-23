"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const mongoose_1 = __importDefault(require("mongoose"));
const envConfig_1 = require("./config/envConfig");
const authRoutes_1 = __importDefault(require("./routes/authRoutes"));
const donorRoutes_1 = __importDefault(require("./routes/donorRoutes"));
const app = (0, express_1.default)();
// Middleware
app.use(express_1.default.json({ limit: "10gb" }));
app.use(express_1.default.urlencoded({
    limit: "10gb",
    extended: true,
}));
app.use((0, cors_1.default)({
    origin: "*",
    methods: ["GET", "POST"],
}));
app.use(express_1.default.static("public"));
// Health check
app.get("/api/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Backend is working",
    });
});
// Donor API
app.use("/api", donorRoutes_1.default);
// Auth API
app.use("/", authRoutes_1.default);
// Start Server
const startServer = async () => {
    try {
        if (!envConfig_1.MONGO_URI) {
            throw new Error("MONGO_URI is not configured");
        }
        await mongoose_1.default.connect(envConfig_1.MONGO_URI, {
            dbName: envConfig_1.DB_NAME,
        });
        console.log("MongoDB Connected Successfully");
        app.listen(envConfig_1.PORT, "0.0.0.0", () => {
            console.log(`Server Started at PORT: ${envConfig_1.PORT}`);
            //   console.log("Donor API Registered: POST /api/donors");
            //   console.log("Donor API Registered: GET /api/donors");
        });
    }
    catch (error) {
        console.error("MongoDB Connection Error:", error);
        process.exit(1);
    }
};
void startServer();
//# sourceMappingURL=index.js.map