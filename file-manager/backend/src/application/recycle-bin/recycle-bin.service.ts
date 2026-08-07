import prisma from "../../infrastructure/prisma/client.js";
import { getStorageProvider } from "../../infrastructure/storage/storage.factory.js";
import { auditService } from "../audit/audit.service.js";
import { permissionService } from "../permissions/permission.service.js";
import { NotFoundError, ForbiddenError } from "../../shared/errors.js";

export class RecycleBinService {
  async list(userId: string, page = 1, pageSize = 50) {
    const isAdmin = await permissionService.isAdmin(userId);
    const ownerFilter = isAdmin ? {} : { ownerId: userId };

    const [files, folders, fileTotal, folderTotal] = await Promise.all([
      prisma.file.findMany({
        where: { deletedAt: { not: null }, ...ownerFilter },
        orderBy: { deletedAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.folder.findMany({
        where: { deletedAt: { not: null }, ...ownerFilter },
        orderBy: { deletedAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.file.count({ where: { deletedAt: { not: null }, ...ownerFilter } }),
      prisma.folder.count({ where: { deletedAt: { not: null }, ...ownerFilter } }),
    ]);

    return {
      files: files.map((f) => ({ ...f, sizeBytes: Number(f.sizeBytes) })),
      folders,
      meta: { page, pageSize, total: fileTotal + folderTotal, fileTotal, folderTotal },
    };
  }

  async restore(userId: string, resourceType: "file" | "folder", resourceIds: string[]) {
    for (const id of resourceIds) {
      if (resourceType === "file") {
        await this.restoreFile(userId, id);
      } else {
        await this.restoreFolder(userId, id);
      }
    }
  }

  private async restoreFile(userId: string, fileId: string) {
    const file = await prisma.file.findUnique({ where: { id: fileId } });
    if (!file || !file.deletedAt) throw new NotFoundError("Deleted file not found");

    const isAdmin = await permissionService.isAdmin(userId);
    if (file.ownerId !== userId && !isAdmin) {
      throw new ForbiddenError("Cannot restore this file");
    }

    await prisma.file.update({
      where: { id: fileId },
      data: { deletedAt: null, deletedById: null },
    });

    await auditService.log({
      userId,
      action: "RESTORE",
      resourceType: "FILE",
      resourceId: fileId,
    });
  }

  private async restoreFolder(userId: string, folderId: string) {
    const folder = await prisma.folder.findUnique({ where: { id: folderId } });
    if (!folder || !folder.deletedAt) throw new NotFoundError("Deleted folder not found");

    const isAdmin = await permissionService.isAdmin(userId);
    if (folder.ownerId !== userId && !isAdmin) {
      throw new ForbiddenError("Cannot restore this folder");
    }

    await prisma.$transaction(async (tx) => {
      await tx.folder.update({
        where: { id: folderId },
        data: { deletedAt: null, deletedById: null },
      });

      await tx.folder.updateMany({
        where: { path: { startsWith: folder.path + "/" } },
        data: { deletedAt: null, deletedById: null },
      });

      await tx.file.updateMany({
        where: { folderId },
        data: { deletedAt: null, deletedById: null },
      });
    });

    await auditService.log({
      userId,
      action: "RESTORE",
      resourceType: "FOLDER",
      resourceId: folderId,
    });
  }

  async permanentDelete(userId: string, resourceType: "file" | "folder", resourceId: string) {
    const isAdmin = await permissionService.isAdmin(userId);
    if (!isAdmin) {
      throw new ForbiddenError("Only administrators can permanently delete items");
    }

    if (resourceType === "file") {
      const file = await prisma.file.findUnique({ where: { id: resourceId } });
      if (!file || !file.deletedAt) throw new NotFoundError("Deleted file not found");

      const provider = getStorageProvider(file.storageProvider);
      await provider.delete(file.storageKey);

      await prisma.$transaction(async (tx) => {
        await tx.fileVersion.deleteMany({ where: { fileId: resourceId } });
        await tx.file.delete({ where: { id: resourceId } });
        await tx.user.update({
          where: { id: file.ownerId },
          data: { storageUsedBytes: { decrement: file.sizeBytes } },
        });
      });
    } else {
      const folder = await prisma.folder.findUnique({ where: { id: resourceId } });
      if (!folder || !folder.deletedAt) throw new NotFoundError("Deleted folder not found");

      const files = await prisma.file.findMany({
        where: {
          OR: [{ folderId: resourceId }, { folder: { path: { startsWith: folder.path + "/" } } }],
        },
      });

      for (const file of files) {
        const provider = getStorageProvider(file.storageProvider);
        await provider.delete(file.storageKey).catch(() => undefined);
      }

      await prisma.folder.deleteMany({
        where: { OR: [{ id: resourceId }, { path: { startsWith: folder.path + "/" } }] },
      });
    }

    await auditService.log({
      userId,
      action: "DELETE",
      resourceType: resourceType === "file" ? "FILE" : "FOLDER",
      resourceId,
      newValue: { permanent: true },
    });
  }
}

export const recycleBinService = new RecycleBinService();
