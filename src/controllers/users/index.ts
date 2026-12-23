import { Router, type Request, type Response } from "express";
import statusCodes from "../../common/statusCodes";
import { requirePermission } from "../../middleware/permissionMiddleware";
import { roleMiddleware } from "../../middleware/roleMiddleware";
import {
  approvePendingUser,
  createUser,
  deleteUser,
  getUserById,
  listPendingUsers,
  listUsers,
  rejectPendingUser,
  updateUser,
  updateUserStatus,
} from "../../services/userService";
import { sendSuccess } from "../../utils/apiResponse";
import { AppError } from "../../utils/appError";
import { asyncHandler } from "../../utils/asyncHandler";

const { ok, created, badRequest } = statusCodes;
const router = Router();

router.get(
  "/api/users",
  requirePermission("users.view"),
  asyncHandler(async (req: Request, res: Response) => {
    const search =
      typeof req.query.search === "string" ? req.query.search : undefined;
    const role =
      typeof req.query.role === "string" ? req.query.role : undefined;
    const status =
      typeof req.query.status === "string" ? req.query.status : undefined;

    const users = await listUsers({
      ...(search !== undefined ? { search } : {}),
      ...(role !== undefined ? { role } : {}),
      ...(status !== undefined ? { status } : {}),
    });

    sendSuccess(res, {
      statusCode: ok,
      message: "Users fetched successfully",
      data: users,
      extra: { count: users.length },
    });
  })
);

// Super Admin: pending self-registered account requests (must precede /:id)
router.get(
  "/api/users/pending",
  roleMiddleware("superadmin"),
  asyncHandler(async (_req: Request, res: Response) => {
    const users = await listPendingUsers();
    sendSuccess(res, {
      statusCode: ok,
      message: "Pending user requests fetched successfully",
      data: users,
      extra: { count: users.length },
    });
  })
);

router.patch(
  "/api/users/:id/approve",
  roleMiddleware("superadmin"),
  asyncHandler(async (req: Request, res: Response) => {
    const role = typeof req.body?.role === "string" ? req.body.role : "";
    const permissions = Array.isArray(req.body?.permissions)
      ? req.body.permissions
      : [];
    const reviewNote =
      typeof req.body?.reviewNote === "string" ? req.body.reviewNote : "";

    if (!role) {
      throw new AppError(
        "Please select a role to assign to this user",
        badRequest
      );
    }

    const user = await approvePendingUser(
      String(req.params.id),
      { role, permissions, reviewNote },
      req.user?.id
    );

    sendSuccess(res, {
      statusCode: ok,
      message: "User approved, role assigned, and account activated",
      data: user,
    });
  })
);

router.patch(
  "/api/users/:id/reject",
  roleMiddleware("superadmin"),
  asyncHandler(async (req: Request, res: Response) => {
    const reason =
      typeof req.body?.reason === "string" ? req.body.reason : "";

    const user = await rejectPendingUser(
      String(req.params.id),
      reason,
      req.user?.id
    );

    sendSuccess(res, {
      statusCode: ok,
      message: "User registration request declined",
      data: user,
    });
  })
);

router.get(
  "/api/users/:id",
  requirePermission("users.view"),
  asyncHandler(async (req: Request, res: Response) => {
    const user = await getUserById(String(req.params.id));
    sendSuccess(res, {
      statusCode: ok,
      message: "User fetched successfully",
      data: user,
    });
  })
);

router.post(
  "/api/users",
  requirePermission("users.create"),
  asyncHandler(async (req: Request, res: Response) => {
    const name = typeof req.body?.name === "string" ? req.body.name : "";
    const email = typeof req.body?.email === "string" ? req.body.email : "";
    const password =
      typeof req.body?.password === "string" ? req.body.password : "";
    const role = typeof req.body?.role === "string" ? req.body.role : "";
    const phone =
      typeof req.body?.phone === "string" ? req.body.phone : undefined;
    const designation =
      typeof req.body?.designation === "string"
        ? req.body.designation
        : undefined;
    const departmentName =
      typeof req.body?.departmentName === "string"
        ? req.body.departmentName
        : undefined;
    const status =
      typeof req.body?.status === "string" ? req.body.status : undefined;
    const permissions = Array.isArray(req.body?.permissions)
      ? req.body.permissions
      : [];

    const user = await createUser({
      name,
      email,
      password,
      role,
      permissions,
      ...(phone !== undefined ? { phone } : {}),
      ...(designation !== undefined ? { designation } : {}),
      ...(departmentName !== undefined ? { departmentName } : {}),
      ...(status !== undefined ? { status } : {}),
    });

    sendSuccess(res, {
      statusCode: created,
      message: "User created successfully",
      data: user,
    });
  })
);

router.patch(
  "/api/users/:id",
  requirePermission("users.edit"),
  asyncHandler(async (req: Request, res: Response) => {
    const user = await updateUser(
      String(req.params.id),
      {
        ...(typeof req.body?.name === "string" ? { name: req.body.name } : {}),
        ...(typeof req.body?.email === "string"
          ? { email: req.body.email }
          : {}),
        ...(typeof req.body?.password === "string"
          ? { password: req.body.password }
          : {}),
        ...(typeof req.body?.role === "string" ? { role: req.body.role } : {}),
        ...(Array.isArray(req.body?.permissions)
          ? { permissions: req.body.permissions }
          : {}),
        ...(typeof req.body?.phone === "string"
          ? { phone: req.body.phone }
          : {}),
        ...(typeof req.body?.designation === "string"
          ? { designation: req.body.designation }
          : {}),
        ...(typeof req.body?.departmentName === "string"
          ? { departmentName: req.body.departmentName }
          : {}),
        ...(typeof req.body?.status === "string"
          ? { status: req.body.status }
          : {}),
      },
      req.user?.id
    );

    sendSuccess(res, {
      statusCode: ok,
      message: "User updated successfully",
      data: user,
    });
  })
);

router.patch(
  "/api/users/:id/status",
  requirePermission("users.edit"),
  asyncHandler(async (req: Request, res: Response) => {
    const status = typeof req.body?.status === "string" ? req.body.status : "";
    if (!status) {
      throw new AppError("Status is required", badRequest);
    }

    const user = await updateUserStatus(
      String(req.params.id),
      status,
      req.user?.id
    );

    sendSuccess(res, {
      statusCode: ok,
      message: "User status updated successfully",
      data: user,
    });
  })
);

router.delete(
  "/api/users/:id",
  requirePermission("users.delete"),
  asyncHandler(async (req: Request, res: Response) => {
    await deleteUser(String(req.params.id), req.user?.id);
    sendSuccess(res, {
      statusCode: ok,
      message: "User deleted successfully",
    });
  })
);

export { router as usersRouter };
