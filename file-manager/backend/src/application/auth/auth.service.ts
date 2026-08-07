import type { Request } from "express";
import { addMinutes } from "./date-utils.js";
import { config } from "../../config.js";
import prisma from "../../infrastructure/prisma/client.js";
import {
  hashPassword,
  signAccessToken,
  signRefreshToken,
  validatePassword,
  verifyPassword,
  verifyRefreshToken,
} from "../../infrastructure/auth/password.service.js";
import { auditService } from "../audit/audit.service.js";
import {
  ConflictError,
  UnauthorizedError,
  ValidationError,
  NotFoundError,
} from "../../shared/errors.js";

export interface AuthContext {
  ipAddress?: string;
  userAgent?: string;
}

const userSelect = {
  id: true,
  email: true,
  name: true,
  status: true,
  storageQuotaBytes: true,
  storageUsedBytes: true,
  timezone: true,
  language: true,
  darkMode: true,
  profilePictureUrl: true,
  createdAt: true,
  role: { select: { id: true, name: true } },
  department: { select: { id: true, name: true } },
} as const;

function serializeUser(user: {
  id: string;
  email: string;
  name: string;
  status: string;
  storageQuotaBytes: bigint;
  storageUsedBytes: bigint;
  timezone: string;
  language: string;
  darkMode: boolean;
  profilePictureUrl: string | null;
  createdAt: Date;
  role: { id: string; name: string };
  department: { id: string; name: string } | null;
}) {
  return {
    ...user,
    storageQuotaBytes: Number(user.storageQuotaBytes),
    storageUsedBytes: Number(user.storageUsedBytes),
    role: user.role.name,
    department: user.department?.name ?? null,
  };
}

export class AuthService {
  async register(name: string, email: string, password: string, ctx: AuthContext) {
    validatePassword(password);

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (existing) {
      throw new ConflictError("Email already registered");
    }

    const userRole = await prisma.role.findUnique({ where: { name: "USER" } });
    if (!userRole) {
      throw new ValidationError("Default USER role not configured. Run database seed.");
    }

    const passwordHash = await hashPassword(password);
    const user = await prisma.user.create({
      data: {
        name: name.trim(),
        email: normalizedEmail,
        passwordHash,
        roleId: userRole.id,
      },
      select: userSelect,
    });

    const tokens = await this.issueTokens(user.id, user.role.name, ctx);
    await auditService.log({
      userId: user.id,
      action: "LOGIN",
      resourceType: "USER",
      resourceId: user.id,
      ipAddress: ctx.ipAddress,
      userAgent: ctx.userAgent,
      newValue: { event: "register" },
    });

    return { user: serializeUser(user), ...tokens };
  }

  async login(email: string, password: string, ctx: AuthContext) {
    const normalizedEmail = email.trim().toLowerCase();
    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      include: { role: true },
    });

    if (!user || user.deletedAt) {
      await this.recordFailedLogin(undefined, ctx);
      throw new UnauthorizedError("Invalid email or password");
    }

    if (user.status === "LOCKED" || user.status === "SUSPENDED" || user.status === "INACTIVE") {
      throw new UnauthorizedError("Account is not active");
    }

    if (user.lockedUntil && user.lockedUntil > new Date()) {
      throw new UnauthorizedError("Account is temporarily locked. Try again later.");
    }

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      await this.recordFailedLogin(user.id, ctx);
      throw new UnauthorizedError("Invalid email or password");
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { failedLoginCount: 0, lockedUntil: null },
    });

    const fullUser = await prisma.user.findUniqueOrThrow({
      where: { id: user.id },
      select: userSelect,
    });

    const tokens = await this.issueTokens(user.id, user.role.name, ctx);
    await auditService.log({
      userId: user.id,
      action: "LOGIN",
      resourceType: "USER",
      resourceId: user.id,
      ipAddress: ctx.ipAddress,
      userAgent: ctx.userAgent,
    });

    return { user: serializeUser(fullUser), ...tokens };
  }

  async refresh(refreshToken: string, ctx: AuthContext) {
    const payload = verifyRefreshToken(refreshToken);
    const stored = await prisma.refreshToken.findFirst({
      where: {
        token: refreshToken,
        userId: payload.userId,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      include: { user: { include: { role: true } } },
    });

    if (!stored || stored.user.deletedAt || stored.user.status !== "ACTIVE") {
      throw new UnauthorizedError("Invalid refresh token");
    }

    await prisma.refreshToken.update({
      where: { id: stored.id },
      data: { revokedAt: new Date() },
    });

    return this.issueTokens(stored.userId, stored.user.role.name, ctx);
  }

  async logout(refreshToken: string, userId: string, ctx: AuthContext) {
    await prisma.refreshToken.updateMany({
      where: { token: refreshToken, userId },
      data: { revokedAt: new Date() },
    });

    await auditService.log({
      userId,
      action: "LOGOUT",
      resourceType: "USER",
      resourceId: userId,
      ipAddress: ctx.ipAddress,
      userAgent: ctx.userAgent,
    });
  }

  async getMe(userId: string) {
    const user = await prisma.user.findFirst({
      where: { id: userId, deletedAt: null },
      select: userSelect,
    });
    if (!user) throw new NotFoundError("User not found");
    return serializeUser(user);
  }

  private async issueTokens(userId: string, role: string, ctx: AuthContext) {
    const accessToken = signAccessToken(userId, role);
    const refreshToken = signRefreshToken(userId);
    const expiresAt = addMinutes(new Date(), 7 * 24 * 60);

    await prisma.refreshToken.create({
      data: {
        token: refreshToken,
        userId,
        expiresAt,
        ipAddress: ctx.ipAddress,
        userAgent: ctx.userAgent,
      },
    });

    return { accessToken, refreshToken };
  }

  private async recordFailedLogin(userId: string | undefined, ctx: AuthContext) {
    await auditService.log({
      userId,
      action: "LOGIN_FAILED",
      resourceType: "USER",
      resourceId: userId,
      ipAddress: ctx.ipAddress,
      userAgent: ctx.userAgent,
    });

    if (!userId) return;

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) return;

    const failedCount = user.failedLoginCount + 1;
    const updates: { failedLoginCount: number; lockedUntil?: Date; status?: "LOCKED" } = {
      failedLoginCount: failedCount,
    };

    if (failedCount >= config.maxFailedLogins) {
      updates.lockedUntil = addMinutes(new Date(), config.lockoutDurationMinutes);
      updates.status = "LOCKED";
    }

    await prisma.user.update({ where: { id: userId }, data: updates });
  }
}

export const authService = new AuthService();

export function getRequestContext(req: Request): AuthContext {
  return {
    ipAddress: req.ip,
    userAgent: req.headers["user-agent"],
  };
}
