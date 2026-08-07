import { Router } from "express";
import multer from "multer";
import { asyncHandler } from "../middleware/error.middleware.js";
import type { AuthRequest } from "../middleware/auth.middleware.js";
import { authMiddleware } from "../middleware/auth.middleware.js";
import { sendSuccess } from "../../shared/response.js";
import { fileService } from "../../application/files/file.service.js";
import {
  bulkFileSchema,
  chunkInitSchema,
  moveFileSchema,
  renameFileSchema,
} from "../validators/schemas.js";
import { paramId } from "../../shared/params.js";

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 100 * 1024 * 1024 } });
const chunkUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

const router = Router();
router.use(authMiddleware);

router.post(
  "/upload",
  upload.array("files", 20),
  asyncHandler(async (req: AuthRequest, res) => {
    const folderId = req.body.folderId as string;
    if (!folderId) {
      res.status(400).json({ data: null, error: "folderId is required" });
      return;
    }

    const files = (req.files as Express.Multer.File[]) ?? [];
    if (files.length === 0 && req.file) {
      files.push(req.file);
    }
    if (files.length === 0) {
      res.status(400).json({ data: null, error: "No files uploaded" });
      return;
    }

    const results = [];
    for (const f of files) {
      const saved = await fileService.upload(
        req.userId!,
        folderId,
        f.originalname,
        f.mimetype || "application/octet-stream",
        f.buffer,
      );
      results.push(saved);
    }

    sendSuccess(res, results, 201);
  }),
);

router.post(
  "/upload/chunk/init",
  asyncHandler(async (req: AuthRequest, res) => {
    const body = chunkInitSchema.parse(req.body);
    const session = await fileService.initChunkedUpload(
      req.userId!,
      body.fileName,
      body.folderId,
      body.mimeType,
      body.totalSize,
      body.totalChunks,
    );
    sendSuccess(res, session, 201);
  }),
);

router.post(
  "/upload/chunk/:sessionId",
  chunkUpload.single("chunk"),
  asyncHandler(async (req: AuthRequest, res) => {
    const chunkIndex = Number(req.body.chunkIndex);
    if (!req.file || Number.isNaN(chunkIndex)) {
      res.status(400).json({ data: null, error: "chunk and chunkIndex required" });
      return;
    }
    const progress = await fileService.uploadChunk(
      req.userId!,
      paramId(req.params.sessionId),
      chunkIndex,
      req.file.buffer,
    );
    sendSuccess(res, progress);
  }),
);

router.post(
  "/upload/chunk/:sessionId/complete",
  asyncHandler(async (req: AuthRequest, res) => {
    const file = await fileService.completeChunkedUpload(req.userId!, paramId(req.params.sessionId));
    sendSuccess(res, file, 201);
  }),
);

router.get(
  "/:id/download",
  asyncHandler(async (req: AuthRequest, res) => {
    const { file, stream, mimeType } = await fileService.download(req.userId!, paramId(req.params.id));
    res.setHeader("Content-Disposition", `attachment; filename="${encodeURIComponent(file.name)}"`);
    res.setHeader("Content-Type", mimeType);
    res.setHeader("Content-Length", String(file.sizeBytes));
    stream.pipe(res);
  }),
);

router.patch(
  "/:id",
  asyncHandler(async (req: AuthRequest, res) => {
    const body = renameFileSchema.parse(req.body);
    const file = await fileService.rename(req.userId!, paramId(req.params.id), body.name);
    sendSuccess(res, file);
  }),
);

router.post(
  "/:id/move",
  asyncHandler(async (req: AuthRequest, res) => {
    const body = moveFileSchema.parse(req.body);
    const file = await fileService.move(req.userId!, paramId(req.params.id), body.folderId);
    sendSuccess(res, file);
  }),
);

router.post(
  "/:id/copy",
  asyncHandler(async (req: AuthRequest, res) => {
    const targetFolderId = req.body.targetFolderId as string | undefined;
    const file = await fileService.copy(req.userId!, paramId(req.params.id), targetFolderId);
    sendSuccess(res, file, 201);
  }),
);

router.post(
  "/:id/duplicate",
  asyncHandler(async (req: AuthRequest, res) => {
    const file = await fileService.duplicate(req.userId!, paramId(req.params.id));
    sendSuccess(res, file, 201);
  }),
);

router.delete(
  "/:id",
  asyncHandler(async (req: AuthRequest, res) => {
    await fileService.softDelete(req.userId!, paramId(req.params.id));
    sendSuccess(res, { deleted: true });
  }),
);

router.post(
  "/bulk",
  asyncHandler(async (req: AuthRequest, res) => {
    const body = bulkFileSchema.parse(req.body);
    const results = await fileService.bulk(
      req.userId!,
      body.fileIds,
      body.action,
      body.targetFolderId,
    );
    sendSuccess(res, results);
  }),
);

export default router;
