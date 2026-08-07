import prisma from "../../infrastructure/prisma/client.js";
import { ForbiddenError, NotFoundError, ConflictError } from "../../shared/errors.js";

export class PermissionService {
  async userHasPermission(userId: string, permission: string): Promise<boolean> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        role: { include: { permissions: { include: { permission: true } } } },
      },
    });
    if (!user) return false;
    return user.role.permissions.some((rp) => rp.permission.code === permission);
  }

  async assertPermission(userId: string, permission: string): Promise<void> {
    const allowed = await this.userHasPermission(userId, permission);
    if (!allowed) {
      throw new ForbiddenError(`Missing permission: ${permission}`);
    }
  }

  async canAccessFolder(userId: string, folderId: string, permission: string): Promise<boolean> {
    const folder = await prisma.folder.findFirst({
      where: { id: folderId, deletedAt: null },
    });
    if (!folder) return false;
    if (folder.ownerId === userId) return true;
    return this.userHasPermission(userId, permission);
  }

  async canAccessFile(userId: string, fileId: string, permission: string): Promise<boolean> {
    const file = await prisma.file.findFirst({
      where: { id: fileId, deletedAt: null },
    });
    if (!file) return false;
    if (file.ownerId === userId) return true;
    return this.userHasPermission(userId, permission);
  }

  async assertFolderAccess(userId: string, folderId: string, permission: string): Promise<void> {
    const allowed = await this.canAccessFolder(userId, folderId, permission);
    if (!allowed) throw new ForbiddenError("Access denied to folder");
  }

  async assertFileAccess(userId: string, fileId: string, permission: string): Promise<void> {
    const allowed = await this.canAccessFile(userId, fileId, permission);
    if (!allowed) throw new ForbiddenError("Access denied to file");
  }

  async isAdmin(userId: string): Promise<boolean> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { role: true },
    });
    return user?.role.name === "ADMIN";
  }
}

export const permissionService = new PermissionService();

export async function assertUniqueFolderName(
  name: string,
  parentId: string | null,
  ownerId: string,
  excludeId?: string,
): Promise<void> {
  const existing = await prisma.folder.findFirst({
    where: {
      name,
      parentId,
      ownerId,
      deletedAt: null,
      ...(excludeId ? { NOT: { id: excludeId } } : {}),
    },
  });
  if (existing) {
    throw new ConflictError(`Folder "${name}" already exists in this location`);
  }
}

export async function getFolderOrThrow(folderId: string) {
  const folder = await prisma.folder.findFirst({ where: { id: folderId, deletedAt: null } });
  if (!folder) throw new NotFoundError("Folder not found");
  return folder;
}
