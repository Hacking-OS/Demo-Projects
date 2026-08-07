import { Router } from "express";
import { asyncHandler } from "../middleware/error.middleware.js";
import type { AuthRequest } from "../middleware/auth.middleware.js";
import { authMiddleware } from "../middleware/auth.middleware.js";
import { sendSuccess } from "../../shared/response.js";
import prisma from "../../infrastructure/prisma/client.js";
import { permissionService } from "../../application/permissions/permission.service.js";
import { paramId } from "../../shared/params.js";
import { NotFoundError } from "../../shared/errors.js";

const router = Router();
router.use(authMiddleware);

router.get(
  "/:id/versions",
  asyncHandler(async (req: AuthRequest, res) => {
    await permissionService.assertFileAccess(req.userId!, paramId(req.params.id), "files.read");

    const file = await prisma.file.findFirst({ where: { id: paramId(req.params.id), deletedAt: null } });
    if (!file) throw new NotFoundError("File not found");

    const versions = await prisma.fileVersion.findMany({
      where: { fileId: file.id },
      orderBy: { versionNumber: "desc" },
    });

    sendSuccess(
      res,
      versions.map((v) => ({ ...v, sizeBytes: Number(v.sizeBytes) })),
    );
  }),
);

router.get(
  "/favorites",
  asyncHandler(async (req: AuthRequest, res) => {
    const favorites = await prisma.favorite.findMany({
      where: { userId: req.userId! },
      include: { file: true },
      orderBy: { createdAt: "desc" },
    });

    sendSuccess(
      res,
      favorites.map((f) => ({
        ...f,
        file: { ...f.file, sizeBytes: Number(f.file.sizeBytes) },
      })),
    );
  }),
);

router.post(
  "/:id/favorite",
  asyncHandler(async (req: AuthRequest, res) => {
    await permissionService.assertFileAccess(req.userId!, paramId(req.params.id), "files.read");

    const favorite = await prisma.favorite.upsert({
      where: {
        userId_fileId: { userId: req.userId!, fileId: paramId(req.params.id) },
      },
      update: {},
      create: { userId: req.userId!, fileId: paramId(req.params.id) },
    });

    sendSuccess(res, favorite, 201);
  }),
);

export default router;
