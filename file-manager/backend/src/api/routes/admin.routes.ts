import { Router } from "express";
import { asyncHandler } from "../middleware/error.middleware.js";
import type { AuthRequest } from "../middleware/auth.middleware.js";
import { adminMiddleware, authMiddleware } from "../middleware/auth.middleware.js";
import { sendSuccess } from "../../shared/response.js";
import prisma from "../../infrastructure/prisma/client.js";

const router = Router();
router.use(authMiddleware, adminMiddleware);

router.get(
  "/dashboard",
  asyncHandler(async (_req: AuthRequest, res) => {
    const [userCount, fileCount, folderCount, totalStorage, recentAudits, failedLogins] =
      await Promise.all([
        prisma.user.count({ where: { deletedAt: null } }),
        prisma.file.count({ where: { deletedAt: null } }),
        prisma.folder.count({ where: { deletedAt: null } }),
        prisma.file.aggregate({ where: { deletedAt: null }, _sum: { sizeBytes: true } }),
        prisma.auditLog.findMany({
          orderBy: { createdAt: "desc" },
          take: 20,
          include: { user: { select: { id: true, name: true, email: true } } },
        }),
        prisma.auditLog.count({
          where: { action: "LOGIN_FAILED", createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } },
        }),
      ]);

    sendSuccess(res, {
      userCount,
      fileCount,
      folderCount,
      totalStorageBytes: Number(totalStorage._sum.sizeBytes ?? 0),
      failedLogins24h: failedLogins,
      recentAudits,
    });
  }),
);

router.get(
  "/users",
  asyncHandler(async (_req: AuthRequest, res) => {
    const users = await prisma.user.findMany({
      where: { deletedAt: null },
      select: {
        id: true,
        email: true,
        name: true,
        status: true,
        storageQuotaBytes: true,
        storageUsedBytes: true,
        role: { select: { name: true } },
        department: { select: { name: true } },
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
    });
    sendSuccess(
      res,
      users.map((u) => ({
        ...u,
        storageQuotaBytes: Number(u.storageQuotaBytes),
        storageUsedBytes: Number(u.storageUsedBytes),
      })),
    );
  }),
);

router.get(
  "/audit-logs",
  asyncHandler(async (req: AuthRequest, res) => {
    const page = Number(req.query.page) || 1;
    const pageSize = Math.min(Number(req.query.pageSize) || 50, 200);
    const [logs, total] = await Promise.all([
      prisma.auditLog.findMany({
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: { user: { select: { id: true, name: true, email: true } } },
      }),
      prisma.auditLog.count(),
    ]);
    sendSuccess(res, logs, 200, { page, pageSize, total });
  }),
);

export default router;
