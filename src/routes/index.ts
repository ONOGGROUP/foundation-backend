import { Router } from "express";
import { sendSuccess } from "../utils/apiResponse";
import authRoutes from "./authRoutes";

const router = Router();

router.get("/", (_req, res) => {
  sendSuccess(res, {
    statusCode: 200,
    message: "Foundation Backend API Running",
  });
});

router.use("/api/auth", authRoutes);

export default router;
