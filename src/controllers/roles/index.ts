import { Router, type Request, type Response } from "express";
import statusCodes from "../../common/statusCodes";
import {
  requireAnyPermission,
  requirePermission,
} from "../../middleware/permissionMiddleware";
import {
  createPermission,
  createRole,
  deleteRole,
  getRoleById,
  listPermissions,
  listRoles,
  updateRole,
} from "../../services/roleService";
import { sendSuccess } from "../../utils/apiResponse";
import { AppError } from "../../utils/appError";
import { asyncHandler } from "../../utils/asyncHandler";

const { ok, created, badRequest } = statusCodes;
const router = Router();

// Permissions catalog
router.get(
  "/api/permissions",
  requireAnyPermission("roles.view", "roles.manage", "users.create", "users.edit"),
  asyncHandler(async (_req: Request, res: Response) => {
    const { permissions, groups } = await listPermissions();
    sendSuccess(res, {
      statusCode: ok,
      message: "Permissions fetched successfully",
      data: {
        permissions: permissions.map((p) => ({
          id: p._id.toString(),
          key: p.key,
          label: p.label,
          module: p.module,
          description: p.description,
        })),
        groups,
      },
    });
  })
);

router.post(
  "/api/permissions",
  requirePermission("roles.manage"),
  asyncHandler(async (req: Request, res: Response) => {
    const key = typeof req.body?.key === "string" ? req.body.key : "";
    const label = typeof req.body?.label === "string" ? req.body.label : "";
    const moduleName =
      typeof req.body?.module === "string" ? req.body.module : "";
    const description =
      typeof req.body?.description === "string" ? req.body.description : "";

    if (!key || !label || !moduleName) {
      throw new AppError("key, label, and module are required", badRequest);
    }

    const permission = await createPermission({
      key,
      label,
      module: moduleName,
      description,
    });

    sendSuccess(res, {
      statusCode: created,
      message: "Permission created successfully",
      data: {
        id: permission._id.toString(),
        key: permission.key,
        label: permission.label,
        module: permission.module,
        description: permission.description,
      },
    });
  })
);

// Dynamic Roles CRUD
router.get(
  "/api/roles",
  requireAnyPermission(
    "roles.view",
    "roles.manage",
    "users.view",
    "users.create",
    "users.edit"
  ),
  asyncHandler(async (_req: Request, res: Response) => {
    const roles = await listRoles();
    sendSuccess(res, {
      statusCode: ok,
      message: "Roles fetched successfully",
      data: roles,
    });
  })
);

router.get(
  "/api/roles/:id",
  requireAnyPermission("roles.view", "roles.manage"),
  asyncHandler(async (req: Request, res: Response) => {
    const role = await getRoleById(String(req.params.id));
    sendSuccess(res, {
      statusCode: ok,
      message: "Role fetched successfully",
      data: role,
    });
  })
);

router.post(
  "/api/roles",
  requirePermission("roles.manage"),
  asyncHandler(async (req: Request, res: Response) => {
    const name = typeof req.body?.name === "string" ? req.body.name : "";
    const slug = typeof req.body?.slug === "string" ? req.body.slug : undefined;
    const description =
      typeof req.body?.description === "string"
        ? req.body.description
        : undefined;
    const dashboardPath =
      typeof req.body?.dashboardPath === "string"
        ? req.body.dashboardPath
        : undefined;
    const permissions = Array.isArray(req.body?.permissions)
      ? req.body.permissions
      : [];
    const isActive =
      typeof req.body?.isActive === "boolean" ? req.body.isActive : true;

    const role = await createRole({
      name,
      ...(slug !== undefined ? { slug } : {}),
      ...(description !== undefined ? { description } : {}),
      ...(dashboardPath !== undefined ? { dashboardPath } : {}),
      permissions,
      isActive,
    });

    sendSuccess(res, {
      statusCode: created,
      message: "Role created successfully",
      data: role,
    });
  })
);

router.put(
  "/api/roles/:id",
  requirePermission("roles.manage"),
  asyncHandler(async (req: Request, res: Response) => {
    const role = await updateRole(String(req.params.id), {
      ...(typeof req.body?.name === "string" ? { name: req.body.name } : {}),
      ...(typeof req.body?.description === "string"
        ? { description: req.body.description }
        : {}),
      ...(Array.isArray(req.body?.permissions)
        ? { permissions: req.body.permissions }
        : {}),
      ...(typeof req.body?.dashboardPath === "string"
        ? { dashboardPath: req.body.dashboardPath }
        : {}),
      ...(typeof req.body?.isActive === "boolean"
        ? { isActive: req.body.isActive }
        : {}),
    });

    sendSuccess(res, {
      statusCode: ok,
      message: "Role updated successfully",
      data: role,
    });
  })
);

router.delete(
  "/api/roles/:id",
  requirePermission("roles.manage"),
  asyncHandler(async (req: Request, res: Response) => {
    await deleteRole(String(req.params.id));
    sendSuccess(res, {
      statusCode: ok,
      message: "Role deleted successfully",
    });
  })
);

export { router as rolesRouter };
