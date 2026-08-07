import { Router } from "express";
import { asyncHandler } from "../middleware/error.middleware.js";
import type { AuthRequest } from "../middleware/auth.middleware.js";
import { authMiddleware } from "../middleware/auth.middleware.js";
import { authRateLimiter } from "../middleware/rate-limit.middleware.js";
import { sendSuccess } from "../../shared/response.js";
import { authService, getRequestContext } from "../../application/auth/auth.service.js";
import { loginSchema, refreshSchema, registerSchema } from "../validators/schemas.js";

const router = Router();

router.post(
  "/register",
  authRateLimiter,
  asyncHandler(async (req, res) => {
    const body = registerSchema.parse(req.body);
    const result = await authService.register(body.name, body.email, body.password, getRequestContext(req));
    sendSuccess(res, result, 201);
  }),
);

router.post(
  "/login",
  authRateLimiter,
  asyncHandler(async (req, res) => {
    const body = loginSchema.parse(req.body);
    const result = await authService.login(body.email, body.password, getRequestContext(req));
    sendSuccess(res, result);
  }),
);

router.post(
  "/refresh",
  asyncHandler(async (req, res) => {
    const body = refreshSchema.parse(req.body);
    const tokens = await authService.refresh(body.refreshToken, getRequestContext(req));
    sendSuccess(res, tokens);
  }),
);

router.post(
  "/logout",
  authMiddleware,
  asyncHandler(async (req: AuthRequest, res) => {
    const { refreshToken } = req.body as { refreshToken?: string };
    if (refreshToken) {
      await authService.logout(refreshToken, req.userId!, getRequestContext(req));
    }
    sendSuccess(res, { ok: true });
  }),
);

router.get(
  "/me",
  authMiddleware,
  asyncHandler(async (req: AuthRequest, res) => {
    const user = await authService.getMe(req.userId!);
    sendSuccess(res, user);
  }),
);

export default router;
