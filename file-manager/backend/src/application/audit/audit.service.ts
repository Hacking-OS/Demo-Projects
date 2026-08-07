import type { AuditAction, Prisma, ResourceType } from "@prisma/client";
import prisma from "../../infrastructure/prisma/client.js";

export interface AuditLogInput {
  userId?: string;
  action: AuditAction;
  resourceType: ResourceType;
  resourceId?: string;
  ipAddress?: string;
  userAgent?: string;
  oldValue?: Prisma.InputJsonValue;
  newValue?: Prisma.InputJsonValue;
}

export class AuditService {
  async log(input: AuditLogInput): Promise<void> {
    await prisma.auditLog.create({
      data: {
        userId: input.userId,
        action: input.action,
        resourceType: input.resourceType,
        resourceId: input.resourceId,
        ipAddress: input.ipAddress,
        userAgent: input.userAgent,
        oldValue: input.oldValue,
        newValue: input.newValue,
      },
    });
  }
}

export const auditService = new AuditService();
