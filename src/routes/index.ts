import { Router } from "express";
import { getCurrentUserRouter } from "../controllers/auth/currentUser";
import { loginRouter } from "../controllers/auth/login";
import { getAllDonorsRouter } from "../controllers/donors/getAllDonors";
import { searchDonorsRouter } from "../controllers/donors/searchDonors";
import { healthCheckRouter } from "../controllers/health";
import { currentUser, requireAuth } from "../middleware/authMiddleware";

const routes = Router();

// UN AUTH
[
  healthCheckRouter,
  loginRouter,
].forEach((e) => routes.use("/", e));

// AUTH
[
  getCurrentUserRouter,
  getAllDonorsRouter,
  searchDonorsRouter,
].forEach((e) => routes.use("/", [currentUser, requireAuth], e));

export default routes;
