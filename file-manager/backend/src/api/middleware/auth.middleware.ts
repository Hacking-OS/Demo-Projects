import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { config } from "../../config.js";
import prisma from "../../infrastructure/prisma/client.js";
import { UnauthorizedError, ForbiddenError } from "../../shared/errors.js";

export interface AuthRequest extends Request {
  userId?: string;
  userRole?: string;
  permissions?: string[];
}

export async function authMiddleware(
  req: AuthRequest,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const header = req.headers.authorization;
    if (!header?.startsWith("Bearer ")) {
      throw new UnauthorizedError("Missing or invalid authorization header");
    }

    const token = header.slice(7);
    const payload = jwt.verify(token, config.jwtSecret) as {
      userId: string;
      role: string;
    };

    const user = await prisma.user.findFirst({
      where: { id: payload.userId, deletedAt: null, status: "ACTIVE" },
      include: {
        role: {
          include: {
            permissions: { include: { permission: true } },
          },
        },
      },
    });

    if (!user) {
      throw new UnauthorizedError("User not found or inactive");
    }

    if (user.lockedUntil && user.lockedUntil > new Date()) {
      throw new UnauthorizedError("Account is temporarily locked");
    }

    req.userId = user.id;
    req.userRole = user.role.name;
    req.permissions = user.role.permissions.map((rp) => rp.permission.code);
    next();
  } catch (err) {
    next(err instanceof UnauthorizedError ? err : new UnauthorizedError("Invalid token"));
  }
}

export function requirePermission(...codes: string[]) {
  return (req: AuthRequest, _res: Response, next: NextFunction): void => {
    const perms = req.permissions ?? [];
    const hasAll = codes.every((c) => perms.includes(c));
    if (!hasAll) {
      next(new ForbiddenError("Insufficient permissions"));
      return;
    }
    next();
  };
}

export function adminMiddleware(req: AuthRequest, _res: Response, next: NextFunction): void {
  if (req.userRole !== "ADMIN") {
    next(new ForbiddenError("Admin access required"));
    return;
  }
  next();
}
