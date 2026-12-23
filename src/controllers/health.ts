import { Router, type Request, type Response } from "express";
import statusCodes from "../common/statusCodes";
import { sendSuccess } from "../utils/apiResponse";

const { ok } = statusCodes;
const router = Router();

router.get("/", (_req: Request, res: Response) => {
  sendSuccess(res, {
    statusCode: ok,
    message: "Foundation Backend API Running",
  });
});

export { router as healthCheckRouter };
