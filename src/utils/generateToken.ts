import jwt, { SignOptions } from "jsonwebtoken";

interface TokenUser {
    id: string;
    email: string;
    role_name?: string;
    role_id?: string;
}

const generateToken = (user: TokenUser): string => {
    const secret = process.env.JWT_SECRET;

    if (!secret) {
        throw new Error("JWT_SECRET is not configured");
    }

    const options: SignOptions = {
        expiresIn: (process.env.JWT_EXPIRES_IN || "1d") as SignOptions["expiresIn"]
    };

    return jwt.sign(
        {
            id: user.id,
            email: user.email,
            role: user.role_name,
            role_id: user.role_id
        },
        secret,
        options
    );
};

export default generateToken;
