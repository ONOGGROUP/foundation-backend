const express = require("express");
const cors = require("cors");
require("dotenv").config();





const pool = require("./config/db");
const authRoutes = require("./routes/authRoutes");

const app = express();

app.use(cors());


app.use(cors({
    origin: "http://localhost:5173",
    credentials: true
}));

app.use(express.json());


app.get("/", (req, res) => {
    res.send("Backend Server Running Successfully");
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});