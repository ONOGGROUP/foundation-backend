"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const generateToken = (user) => {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
        throw new Error("JWT_SECRET is not configured");
    }
    const options = {
        expiresIn: (process.env.JWT_EXPIRES_IN || "1d")
    };
    return jsonwebtoken_1.default.sign({
        id: user.id,
        email: user.email,
        role: user.role_name,
        role_id: user.role_id
    }, secret, options);
};
exports.default = generateToken;
//# sourceMappingURL=generateToken.js.map