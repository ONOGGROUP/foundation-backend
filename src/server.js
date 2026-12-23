
// const express = require("express");
// require("dotenv").config();

// const connectDB = require("./config/db");
// const authRoutes = require("./routes/authRoutes");

// const app = express();

// // Middleware
// app.use(express.json());
// app.use(express.urlencoded({ extended: true }));

// // Health Check API
// app.get("/", (req, res) => {
//     res.status(200).json({
//         success: true,
//         message: "Foundation Backend API Running"
//     });
// });

// // Authentication Routes
// app.use("/api/auth", authRoutes);

// // Server Configuration
// const PORT = process.env.PORT || 5000;

// // Start Server
// const startServer = async () => {
//     try {
//         await connectDB();

//         app.listen(PORT, () => {
//             console.log(`Server running on port ${PORT}`);
//         });

//     } catch (error) {
//         console.error("Server Startup Error:", error.message);
//         process.exit(1);
//     }
// };

// startServer();
