import { NextFunction, Request, Response } from "express";

interface AuthenticatedRequest extends Request {
    user?: {
        role: string;
    };
}

const roleMiddleware = (...allowedRoles: string[]) => {
    return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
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

export default roleMiddleware;
