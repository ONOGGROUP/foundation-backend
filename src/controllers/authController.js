
const User = require("../models/userModel");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

exports.login = async (req, res) => {
    try {
        // return res.status(200).json({
        //     success: true,
        //     message: "Login successful",
        // })
        const { email, password } = req.body;

        if (!email || !password) {
          return res.status(400).json({
            success: false,
            message: "Email and password are required"
          });
        }

        // Find user by email
        const user = await User.findOne({
          email: email.trim().toLowerCase()
        }).select("+password");

        if (!user) {
          return res.status(401).json({
            success: false,
            message: "Invalid email or password"
          });
        }

        // Check account status
        if (user.status !== "active") {
          return res.status(403).json({
            success: false,
            message: "Your account is inactive or blocked"
          });
        }

        // Verify password
        const isMatch = await bcrypt.compare(
          password,
          user.password
        );

        if (!isMatch) {
          return res.status(401).json({
            success: false,
            message: "Invalid email or password"
          });
        }

        // Generate JWT token
        const token = jwt.sign(
          {
            id: user._id,
            role: user.role
          },
          process.env.JWT_SECRET,
          {
            expiresIn: "1d"
          }
        );

        // Update last login
        user.lastLogin = new Date();
        await user.save();

        return res.status(200).json({
          success: true,
          message: "Login successful",
          token,
          user: {
            id: user._id,
            name: user.name,
            email: user.email,
            role: user.role,
            department: user.department,
            permissions: user.permissions
          }
        });

    } catch (error) {
        console.error("Login Error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};
