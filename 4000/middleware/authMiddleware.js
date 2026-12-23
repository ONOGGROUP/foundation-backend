"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const authMiddleware = (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                success: false,
                message: "Authentication token required"
            });
        }
        const secret = process.env.JWT_SECRET;
        if (!secret) {
            throw new Error("JWT_SECRET is not configured");
        }
        const token = authHeader.split(" ")[1];
        req.user = jsonwebtoken_1.default.verify(token, secret);
        next();
    }
    catch {
        return res.status(401).json({
            success: false,
            message: "Invalid or expired token"
        });
    }
};
exports.default = authMiddleware;
//# sourceMappingURL=authMiddleware.js.map