import { Router } from "express";
import { getCurrentUserRouter } from "../controllers/auth/currentUser";
import { forgotPasswordRouter } from "../controllers/auth/forgotPassword";
import { loginRouter } from "../controllers/auth/login";
import { registerRouter } from "../controllers/auth/register";
import { resetPasswordRouter } from "../controllers/auth/resetPassword";
import { dashboardRouter } from "../controllers/dashboard";
import { getAllDonorsRouter } from "../controllers/donors/getAllDonors";
import { searchDonorsRouter } from "../controllers/donors/searchDonors";
import { healthCheckRouter } from "../controllers/health";
import { rolesRouter } from "../controllers/roles";
import { usersRouter } from "../controllers/users";
import { currentUser, requireAuth } from "../middleware/authMiddleware";

const routes = Router();

// UN AUTH
[
  healthCheckRouter,
  loginRouter,
  registerRouter,
  forgotPasswordRouter,
  resetPasswordRouter,
].forEach((e) => routes.use("/", e));

// AUTH
[
  getCurrentUserRouter,
  dashboardRouter,
  rolesRouter,
  usersRouter,
  getAllDonorsRouter,
  searchDonorsRouter,
].forEach((e) => routes.use("/", [currentUser, requireAuth], e));

export default routes;
