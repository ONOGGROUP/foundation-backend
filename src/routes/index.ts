import { Router } from "express";
import { changePasswordRouter } from "../controllers/auth/changePassword";
import { getCurrentUserRouter } from "../controllers/auth/currentUser";
import { forgotPasswordRouter } from "../controllers/auth/forgotPassword";
import { loginRouter } from "../controllers/auth/login";
import { registerRouter } from "../controllers/auth/register";
import { resetPasswordRouter } from "../controllers/auth/resetPassword";
import { dashboardRouter } from "../controllers/dashboard";
import { getAllDonorsRouter } from "../controllers/donors/getAllDonors";
import { searchDonorsRouter } from "../controllers/donors/searchDonors";
import { expensesRouter } from "../controllers/expenses";
import { campaignExpensesRouter } from "../controllers/expenses/campaign";
import { extraExpensesRouter } from "../controllers/expenses/extra";
import { healthCheckRouter } from "../controllers/health";
import { reportsRouter } from "../controllers/reports";
import { rolesRouter } from "../controllers/roles";
import { settingsRouter } from "../controllers/settings";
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
  changePasswordRouter,
  dashboardRouter,
  reportsRouter,
  expensesRouter,
  campaignExpensesRouter,
  extraExpensesRouter,
  rolesRouter,
  settingsRouter,
  usersRouter,
  getAllDonorsRouter,
  searchDonorsRouter,
].forEach((e) => routes.use("/", [currentUser, requireAuth], e));

export default routes;
