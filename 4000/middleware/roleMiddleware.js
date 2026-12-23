"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const roleMiddleware = (...allowedRoles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized access"
            });
        }
        if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: "Access denied"
            });
        }
        next();
    };
};
exports.default = roleMiddleware;
//# sourceMappingURL=roleMiddleware.js.map