import prisma from "../../infrastructure/prisma/client.js";
import { auditService } from "../audit/audit.service.js";
import {
  assertUniqueFolderName,
  getFolderOrThrow,
  permissionService,
} from "../permissions/permission.service.js";
import { NotFoundError, ValidationError } from "../../shared/errors.js";

function buildPath(name: string, parentPath: string | null): string {
  if (!parentPath || parentPath === "/") return `/${name}`;
  return `${parentPath}/${name}`.replace(/\/+/g, "/");
}

export class FolderService {
  async create(userId: string, name: string, parentId?: string | null) {
    await permissionService.assertPermission(userId, "folders.write");

    let parentPath: string | null = "/";
    if (parentId) {
      const parent = await getFolderOrThrow(parentId);
      await permissionService.assertFolderAccess(userId, parentId, "folders.write");
      parentPath = parent.path;
    }

    await assertUniqueFolderName(name, parentId ?? null, userId);

    const folder = await prisma.folder.create({
      data: {
        name,
        parentId: parentId ?? null,
        ownerId: userId,
        path: buildPath(name, parentPath),
      },
    });

    await auditService.log({
      userId,
      action: "UPLOAD",
      resourceType: "FOLDER",
      resourceId: folder.id,
      newValue: { name, parentId },
    });

    return folder;
  }

  async getTree(userId: string) {
    await permissionService.assertPermission(userId, "folders.read");

    const folders = await prisma.folder.findMany({
      where: {
        deletedAt: null,
        OR: [{ ownerId: userId }, { ownerId: userId }],
      },
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        parentId: true,
        path: true,
        ownerId: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    const isAdmin = await permissionService.isAdmin(userId);
    if (isAdmin) {
      return prisma.folder.findMany({
        where: { deletedAt: null },
        orderBy: { name: "asc" },
        select: {
          id: true,
          name: true,
          parentId: true,
          path: true,
          ownerId: true,
          createdAt: true,
          updatedAt: true,
        },
      });
    }

    return folders;
  }

  async getChildren(
    userId: string,
    folderId: string,
    options: {
      page: number;
      pageSize: number;
      sortBy: string;
      sortOrder: "asc" | "desc";
      extension?: string;
      search?: string;
    },
  ) {
    await permissionService.assertFolderAccess(userId, folderId, "folders.read");

    const folderWhere = { parentId: folderId, deletedAt: null };
    const fileWhere: Record<string, unknown> = { folderId, deletedAt: null };

    if (options.extension) fileWhere.extension = options.extension;
    if (options.search) fileWhere.name = { contains: options.search };

    const orderBy =
      options.sortBy === "sizeBytes"
        ? { sizeBytes: options.sortOrder }
        : options.sortBy === "updatedAt"
          ? { updatedAt: options.sortOrder }
          : { name: options.sortOrder };

    const [folders, files, folderTotal, fileTotal] = await Promise.all([
      prisma.folder.findMany({
        where: folderWhere,
        orderBy: { name: options.sortOrder },
        skip: (options.page - 1) * options.pageSize,
        take: options.pageSize,
      }),
      prisma.file.findMany({
        where: fileWhere,
        orderBy,
        skip: (options.page - 1) * options.pageSize,
        take: options.pageSize,
      }),
      prisma.folder.count({ where: folderWhere }),
      prisma.file.count({ where: fileWhere }),
    ]);

    const breadcrumbs = await this.getBreadcrumbs(folderId);

    return {
      folders,
      files: files.map((f) => ({
        ...f,
        sizeBytes: Number(f.sizeBytes),
      })),
      breadcrumbs,
      meta: {
        page: options.page,
        pageSize: options.pageSize,
        total: folderTotal + fileTotal,
        folderTotal,
        fileTotal,
      },
    };
  }

  async getBreadcrumbs(folderId: string) {
    const crumbs: { id: string; name: string }[] = [];
    let current = await prisma.folder.findUnique({ where: { id: folderId } });
    while (current) {
      crumbs.unshift({ id: current.id, name: current.name });
      if (!current.parentId) break;
      current = await prisma.folder.findUnique({ where: { id: current.parentId } });
    }
    return crumbs;
  }

  async rename(userId: string, folderId: string, name: string) {
    await permissionService.assertFolderAccess(userId, folderId, "folders.write");
    const folder = await getFolderOrThrow(folderId);
    await assertUniqueFolderName(name, folder.parentId, folder.ownerId, folderId);

    const oldPath = folder.path;
    const parentPath = folder.parentId
      ? (await getFolderOrThrow(folder.parentId)).path
      : "/";
    const newPath = buildPath(name, parentPath);

    const updated = await prisma.$transaction(async (tx) => {
      const result = await tx.folder.update({
        where: { id: folderId },
        data: { name, path: newPath },
      });

      const descendants = await tx.folder.findMany({
        where: { path: { startsWith: oldPath + "/" }, deletedAt: null },
      });

      for (const desc of descendants) {
        await tx.folder.update({
          where: { id: desc.id },
          data: { path: desc.path.replace(oldPath, newPath) },
        });
      }

      return result;
    });

    await auditService.log({
      userId,
      action: "RENAME",
      resourceType: "FOLDER",
      resourceId: folderId,
      oldValue: { name: folder.name },
      newValue: { name },
    });

    return updated;
  }

  async softDelete(userId: string, folderId: string) {
    await permissionService.assertFolderAccess(userId, folderId, "folders.delete");
    const folder = await getFolderOrThrow(folderId);

    await prisma.$transaction(async (tx) => {
      const now = new Date();
      await tx.folder.update({
        where: { id: folderId },
        data: { deletedAt: now, deletedById: userId },
      });

      const descendants = await tx.folder.findMany({
        where: { path: { startsWith: folder.path + "/" }, deletedAt: null },
      });

      for (const desc of descendants) {
        await tx.folder.update({
          where: { id: desc.id },
          data: { deletedAt: now, deletedById: userId },
        });
      }

      await tx.file.updateMany({
        where: {
          OR: [
            { folderId },
            { folderId: { in: descendants.map((d) => d.id) } },
          ],
          deletedAt: null,
        },
        data: { deletedAt: now, deletedById: userId },
      });
    });

    await auditService.log({
      userId,
      action: "DELETE",
      resourceType: "FOLDER",
      resourceId: folderId,
    });
  }

  async getRootFolder(userId: string) {
    let root = await prisma.folder.findFirst({
      where: { ownerId: userId, parentId: null, name: "Root", deletedAt: null },
    });

    if (!root) {
      root = await prisma.folder.create({
        data: {
          name: "Root",
          parentId: null,
          ownerId: userId,
          path: "/Root",
        },
      });
    }

    return root;
  }
}

export const folderService = new FolderService();
