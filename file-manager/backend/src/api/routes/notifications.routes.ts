import { Router } from "express";
import { asyncHandler } from "../middleware/error.middleware.js";
import type { AuthRequest } from "../middleware/auth.middleware.js";
import { authMiddleware } from "../middleware/auth.middleware.js";
import { sendSuccess } from "../../shared/response.js";

/** Phase 3 placeholder — in-app, email, webhook notifications. */
const router = Router();
router.use(authMiddleware);

router.get(
  "/",
  asyncHandler(async (req: AuthRequest, res) => {
    sendSuccess(res, [], 200, { userId: req.userId, message: "Notifications module — Phase 3" });
  }),
);

export default router;
