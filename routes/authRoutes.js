
const express = require("express");
const router = express.Router();

const {
    login,
    profile
} = require("../controllers/authController");

const authMiddleware = require("../middleware/authMiddleware");
const roleMiddleware = require("../middleware/roleMiddleware");

// Public login
router.post("/login", login);

// Protected profile
router.get("/profile", authMiddleware, profile);

// Admin-only test route
router.get(
    "/admin",
    authMiddleware,
    roleMiddleware("admin"),
    (req, res) => {
        res.json({
            success: true,
            message: "Welcome Admin"
        });
    }
);

module.exports = router;
