import { Router } from "express";
import { asyncHandler } from "../middleware/error.middleware.js";
import type { AuthRequest } from "../middleware/auth.middleware.js";
import { authMiddleware } from "../middleware/auth.middleware.js";
import { sendSuccess } from "../../shared/response.js";
import prisma from "../../infrastructure/prisma/client.js";
import { permissionService } from "../../application/permissions/permission.service.js";

const router = Router();
router.use(authMiddleware);

router.get(
  "/",
  asyncHandler(async (req: AuthRequest, res) => {
    await permissionService.assertPermission(req.userId!, "files.read");

    const q = String(req.query.q ?? "").trim();
    const extension = String(req.query.extension ?? "").trim();
    const ownerId = String(req.query.ownerId ?? "").trim();
    const dateFrom = req.query.dateFrom ? new Date(String(req.query.dateFrom)) : undefined;
    const dateTo = req.query.dateTo ? new Date(String(req.query.dateTo)) : undefined;
    const page = Math.max(1, Number(req.query.page) || 1);
    const pageSize = Math.min(100, Number(req.query.pageSize) || 50);

    const isAdmin = await permissionService.isAdmin(req.userId!);

    const where: Record<string, unknown> = {
      deletedAt: null,
      ...(isAdmin ? {} : { ownerId: req.userId }),
      ...(q ? { name: { contains: q } } : {}),
      ...(extension ? { extension } : {}),
      ...(ownerId ? { ownerId } : {}),
      ...(dateFrom || dateTo
        ? {
            updatedAt: {
              ...(dateFrom ? { gte: dateFrom } : {}),
              ...(dateTo ? { lte: dateTo } : {}),
            },
          }
        : {}),
    };

    const [files, total] = await Promise.all([
      prisma.file.findMany({
        where,
        orderBy: { updatedAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.file.count({ where }),
    ]);

    sendSuccess(
      res,
      files.map((f: { sizeBytes: any; }) => ({ ...f, sizeBytes: Number(f.sizeBytes) })),
      200,
      { page, pageSize, total },
    );
  }),
);

export default router;
