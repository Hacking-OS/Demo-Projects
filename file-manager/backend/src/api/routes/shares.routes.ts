import { Router } from "express";
import { asyncHandler } from "../middleware/error.middleware.js";
import type { AuthRequest } from "../middleware/auth.middleware.js";
import { authMiddleware, requirePermission } from "../middleware/auth.middleware.js";
import { sendSuccess } from "../../shared/response.js";

/** Phase 3 placeholder — share links and ACL endpoints will be implemented here. */
const router = Router();
router.use(authMiddleware);

router.get(
  "/",
  requirePermission("files.share"),
  asyncHandler(async (_req: AuthRequest, res) => {
    sendSuccess(res, [], 200, { message: "Sharing module — Phase 3" });
  }),
);

export default router;
