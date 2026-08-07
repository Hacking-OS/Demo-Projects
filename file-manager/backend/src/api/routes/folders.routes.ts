import { Router } from "express";
import { asyncHandler } from "../middleware/error.middleware.js";
import type { AuthRequest } from "../middleware/auth.middleware.js";
import { authMiddleware } from "../middleware/auth.middleware.js";
import { sendSuccess } from "../../shared/response.js";
import { folderService } from "../../application/folders/folder.service.js";
import {
  createFolderSchema,
  listQuerySchema,
  renameFolderSchema,
} from "../validators/schemas.js";
import { paramId } from "../../shared/params.js";

const router = Router();
router.use(authMiddleware);

router.get(
  "/tree",
  asyncHandler(async (req: AuthRequest, res) => {
    const tree = await folderService.getTree(req.userId!);
    sendSuccess(res, tree);
  }),
);

router.get(
  "/root",
  asyncHandler(async (req: AuthRequest, res) => {
    const root = await folderService.getRootFolder(req.userId!);
    sendSuccess(res, root);
  }),
);

router.post(
  "/",
  asyncHandler(async (req: AuthRequest, res) => {
    const body = createFolderSchema.parse(req.body);
    const folder = await folderService.create(req.userId!, body.name, body.parentId);
    sendSuccess(res, folder, 201);
  }),
);

router.get(
  "/:id/children",
  asyncHandler(async (req: AuthRequest, res) => {
    const query = listQuerySchema.parse(req.query);
    const result = await folderService.getChildren(req.userId!, paramId(req.params.id), query);
    sendSuccess(res, result, 200, result.meta);
  }),
);

router.patch(
  "/:id",
  asyncHandler(async (req: AuthRequest, res) => {
    const body = renameFolderSchema.parse(req.body);
    const folder = await folderService.rename(req.userId!, paramId(req.params.id), body.name);
    sendSuccess(res, folder);
  }),
);

router.delete(
  "/:id",
  asyncHandler(async (req: AuthRequest, res) => {
    await folderService.softDelete(req.userId!, paramId(req.params.id));
    sendSuccess(res, { deleted: true });
  }),
);

export default router;
