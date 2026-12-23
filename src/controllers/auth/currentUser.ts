import { Router, type Request, type Response } from "express";
import statusCodes from "../../common/statusCodes";
import { sendError, sendSuccess } from "../../utils/apiResponse";

const { ok, unauthorized } = statusCodes;
const router = Router();

router.get("/api/auth/me", (req: Request, res: Response) => {
  if (!req.currentUser) {
    sendError(res, unauthorized, "Unauthorized access");
    return;
  }

  sendSuccess(res, {
    statusCode: ok,
    message: "Current user fetched successfully",
    data: req.currentUser,
  });
});

export { router as getCurrentUserRouter };
