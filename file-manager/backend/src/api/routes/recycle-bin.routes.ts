import { Router } from "express";
import { asyncHandler } from "../middleware/error.middleware.js";
import type { AuthRequest } from "../middleware/auth.middleware.js";
import { authMiddleware } from "../middleware/auth.middleware.js";
import { sendSuccess } from "../../shared/response.js";
import { recycleBinService } from "../../application/recycle-bin/recycle-bin.service.js";
import { restoreSchema } from "../validators/schemas.js";
import { paramId } from "../../shared/params.js";

const router = Router();
router.use(authMiddleware);

router.get(
  "/",
  asyncHandler(async (req: AuthRequest, res) => {
    const page = Number(req.query.page) || 1;
    const pageSize = Math.min(Number(req.query.pageSize) || 50, 100);
    const result = await recycleBinService.list(req.userId!, page, pageSize);
    sendSuccess(res, result, 200, result.meta);
  }),
);

router.post(
  "/restore",
  asyncHandler(async (req: AuthRequest, res) => {
    const body = restoreSchema.parse(req.body);
    await recycleBinService.restore(req.userId!, body.resourceType, body.resourceIds);
    sendSuccess(res, { restored: true });
  }),
);

router.delete(
  "/:resourceType/:id",
  asyncHandler(async (req: AuthRequest, res) => {
    const resourceType = paramId(req.params.resourceType) as "file" | "folder";
    if (resourceType !== "file" && resourceType !== "folder") {
      res.status(400).json({ data: null, error: "resourceType must be file or folder" });
      return;
    }
    await recycleBinService.permanentDelete(req.userId!, resourceType, paramId(req.params.id));
    sendSuccess(res, { deleted: true });
  }),
);

export default router;
