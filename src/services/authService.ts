import { User } from "../models/userModel";
import type { LoginResult } from "../types/auth";
import { AppError } from "../utils/appError";
import { generateToken } from "../utils/generateToken";

export const loginUser = async (
  rawEmail: string,
  password: string
): Promise<LoginResult> => {
  const email = rawEmail.trim().toLowerCase();

  const user = await User.findOne({ email }).select("+password");

  if (!user) {
    throw new AppError("Invalid email or password", 401);
  }

  if (user.status !== "active") {
    throw new AppError("Your account is inactive or blocked", 403);
  }

  const isPasswordValid = await user.comparePassword(password);

  if (!isPasswordValid) {
    throw new AppError("Invalid email or password", 401);
  }

  const token = generateToken({
    id: user._id.toString(),
    role: user.role,
    email: user.email,
  });

  user.lastLogin = new Date();
  await user.save();

  return {
    token,
    user: user.toPublicJSON(),
  };
};
