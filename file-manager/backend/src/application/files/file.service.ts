import { createHash, randomUUID } from "node:crypto";
import type { StorageProviderType } from "@prisma/client";
import { config } from "../../config.js";
import prisma from "../../infrastructure/prisma/client.js";
import { getStorageProvider } from "../../infrastructure/storage/storage.factory.js";
import { auditService } from "../audit/audit.service.js";
import { addHours } from "../auth/date-utils.js";
import { permissionService } from "../permissions/permission.service.js";
import { getFolderOrThrow } from "../permissions/permission.service.js";
import { getExtension } from "../../api/validators/schemas.js";
import { ConflictError, NotFoundError, ValidationError } from "../../shared/errors.js";

function storageBlobKey(id: string): string {
  return `blobs/${id}`;
}

function chunkStorageKey(sessionId: string): string {
  return `chunks/${sessionId}`;
}

export class FileService {
  async upload(
    userId: string,
    folderId: string,
    fileName: string,
    mimeType: string,
    buffer: Buffer,
    providerType?: StorageProviderType,
  ) {
    await permissionService.assertFolderAccess(userId, folderId, "files.write");
    await getFolderOrThrow(folderId);

    const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
    const newSize = BigInt(buffer.length);
    if (user.storageUsedBytes + newSize > user.storageQuotaBytes) {
      throw new ValidationError("Storage quota exceeded");
    }

    const storageKey = storageBlobKey(randomUUID());
    const provider = getStorageProvider(providerType);
    const stored = await provider.write(storageKey, buffer, buffer.length);

    const file = await prisma.$transaction(async (tx) => {
      const created = await tx.file.create({
        data: {
          name: fileName,
          folderId,
          ownerId: userId,
          storageKey: stored.storageKey,
          storageProvider: provider.type,
          mimeType,
          extension: getExtension(fileName),
          sizeBytes: BigInt(stored.sizeBytes),
          sha256: stored.sha256,
          createdById: userId,
          modifiedById: userId,
        },
      });

      await tx.fileVersion.create({
        data: {
          fileId: created.id,
          versionNumber: 1,
          storageKey: stored.storageKey,
          sizeBytes: BigInt(stored.sizeBytes),
          sha256: stored.sha256,
          createdById: userId,
          comment: "Initial upload",
        },
      });

      await tx.user.update({
        where: { id: userId },
        data: { storageUsedBytes: { increment: BigInt(stored.sizeBytes) } },
      });

      return created;
    });

    await auditService.log({
      userId,
      action: "UPLOAD",
      resourceType: "FILE",
      resourceId: file.id,
      newValue: { name: fileName, size: stored.sizeBytes },
    });

    return { ...file, sizeBytes: Number(file.sizeBytes) };
  }

  async download(userId: string, fileId: string) {
    await permissionService.assertFileAccess(userId, fileId, "files.read");
    const file = await prisma.file.findFirst({ where: { id: fileId, deletedAt: null } });
    if (!file) throw new NotFoundError("File not found");

    const provider = getStorageProvider(file.storageProvider);
    const result = await provider.read(file.storageKey);

    await auditService.log({
      userId,
      action: "DOWNLOAD",
      resourceType: "FILE",
      resourceId: fileId,
    });

    return { file, stream: result.stream, mimeType: file.mimeType };
  }

  async rename(userId: string, fileId: string, name: string) {
    await permissionService.assertFileAccess(userId, fileId, "files.write");
    const file = await prisma.file.findFirst({ where: { id: fileId, deletedAt: null } });
    if (!file) throw new NotFoundError("File not found");

    const updated = await prisma.file.update({
      where: { id: fileId },
      data: {
        name,
        extension: getExtension(name),
        modifiedById: userId,
      },
    });

    await auditService.log({
      userId,
      action: "RENAME",
      resourceType: "FILE",
      resourceId: fileId,
      oldValue: { name: file.name },
      newValue: { name },
    });

    return { ...updated, sizeBytes: Number(updated.sizeBytes) };
  }

  async move(userId: string, fileId: string, targetFolderId: string) {
    await permissionService.assertFileAccess(userId, fileId, "files.write");
    await permissionService.assertFolderAccess(userId, targetFolderId, "files.write");
    await getFolderOrThrow(targetFolderId);

    const file = await prisma.file.findFirst({ where: { id: fileId, deletedAt: null } });
    if (!file) throw new NotFoundError("File not found");

    const updated = await prisma.file.update({
      where: { id: fileId },
      data: { folderId: targetFolderId, modifiedById: userId },
    });

    await auditService.log({
      userId,
      action: "MOVE",
      resourceType: "FILE",
      resourceId: fileId,
      oldValue: { folderId: file.folderId },
      newValue: { folderId: targetFolderId },
    });

    return { ...updated, sizeBytes: Number(updated.sizeBytes) };
  }

  async copy(userId: string, fileId: string, targetFolderId?: string) {
    await permissionService.assertFileAccess(userId, fileId, "files.read");
    const file = await prisma.file.findFirst({ where: { id: fileId, deletedAt: null } });
    if (!file) throw new NotFoundError("File not found");

    const destFolderId = targetFolderId ?? file.folderId;
    await permissionService.assertFolderAccess(userId, destFolderId, "files.write");

    const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
    if (user.storageUsedBytes + file.sizeBytes > user.storageQuotaBytes) {
      throw new ValidationError("Storage quota exceeded");
    }

    const provider = getStorageProvider(file.storageProvider);
    const source = await provider.read(file.storageKey);
    const chunks: Buffer[] = [];
    for await (const chunk of source.stream) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    }
    const buffer = Buffer.concat(chunks);

    const newKey = storageBlobKey(randomUUID());
    const stored = await provider.write(newKey, buffer);

    const copyName = await this.uniqueCopyName(destFolderId, file.name);

    const copy = await prisma.$transaction(async (tx) => {
      const created = await tx.file.create({
        data: {
          name: copyName,
          folderId: destFolderId,
          ownerId: userId,
          storageKey: stored.storageKey,
          storageProvider: file.storageProvider,
          mimeType: file.mimeType,
          extension: file.extension,
          sizeBytes: BigInt(stored.sizeBytes),
          sha256: stored.sha256,
          createdById: userId,
          modifiedById: userId,
        },
      });

      await tx.fileVersion.create({
        data: {
          fileId: created.id,
          versionNumber: 1,
          storageKey: stored.storageKey,
          sizeBytes: BigInt(stored.sizeBytes),
          sha256: stored.sha256,
          createdById: userId,
          comment: `Copied from ${file.name}`,
        },
      });

      await tx.user.update({
        where: { id: userId },
        data: { storageUsedBytes: { increment: BigInt(stored.sizeBytes) } },
      });

      return created;
    });

    await auditService.log({
      userId,
      action: "COPY",
      resourceType: "FILE",
      resourceId: copy.id,
      newValue: { sourceFileId: fileId },
    });

    return { ...copy, sizeBytes: Number(copy.sizeBytes) };
  }

  async duplicate(userId: string, fileId: string) {
    const file = await prisma.file.findFirst({ where: { id: fileId, deletedAt: null } });
    if (!file) throw new NotFoundError("File not found");
    return this.copy(userId, fileId, file.folderId);
  }

  async softDelete(userId: string, fileId: string) {
    await permissionService.assertFileAccess(userId, fileId, "files.delete");
    const file = await prisma.file.findFirst({ where: { id: fileId, deletedAt: null } });
    if (!file) throw new NotFoundError("File not found");

    await prisma.file.update({
      where: { id: fileId },
      data: { deletedAt: new Date(), deletedById: userId },
    });

    await auditService.log({
      userId,
      action: "DELETE",
      resourceType: "FILE",
      resourceId: fileId,
    });
  }

  async bulk(userId: string, fileIds: string[], action: "delete" | "move" | "copy", targetFolderId?: string) {
    const results = [];
    for (const fileId of fileIds) {
      if (action === "delete") {
        await this.softDelete(userId, fileId);
        results.push({ fileId, status: "deleted" });
      } else if (action === "move" && targetFolderId) {
        const moved = await this.move(userId, fileId, targetFolderId);
        results.push({ fileId, status: "moved", file: moved });
      } else if (action === "copy" && targetFolderId) {
        const copied = await this.copy(userId, fileId, targetFolderId);
        results.push({ fileId, status: "copied", file: copied });
      }
    }
    return results;
  }

  async initChunkedUpload(
    userId: string,
    fileName: string,
    folderId: string,
    mimeType: string,
    totalSize: number,
    totalChunks: number,
  ) {
    await permissionService.assertFolderAccess(userId, folderId, "files.write");

    const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
    if (user.storageUsedBytes + BigInt(totalSize) > user.storageQuotaBytes) {
      throw new ValidationError("Storage quota exceeded");
    }

    const sessionId = randomUUID();
    const storageKey = chunkStorageKey(sessionId);

    const session = await prisma.uploadSession.create({
      data: {
        id: sessionId,
        userId,
        fileName,
        folderId,
        mimeType,
        totalSize: BigInt(totalSize),
        totalChunks,
        storageKey,
        expiresAt: addHours(new Date(), config.uploadSessionTtlHours),
      },
    });

    return {
      sessionId: session.id,
      chunkSize: config.chunkSizeBytes,
      totalChunks: session.totalChunks,
    };
  }

  async uploadChunk(userId: string, sessionId: string, chunkIndex: number, buffer: Buffer) {
    const session = await prisma.uploadSession.findFirst({
      where: {
        id: sessionId,
        userId,
        status: "PENDING",
        expiresAt: { gt: new Date() },
      },
    });
    if (!session) throw new NotFoundError("Upload session not found or expired");

    const offset = chunkIndex * config.chunkSizeBytes;
    const provider = getStorageProvider();
    await provider.appendChunk(session.storageKey, buffer, offset);

    const uploadedSize = BigInt(offset + buffer.length);
    await prisma.uploadSession.update({
      where: { id: sessionId },
      data: { uploadedSize },
    });

    return {
      sessionId,
      chunkIndex,
      uploadedSize: Number(uploadedSize),
      totalSize: Number(session.totalSize),
      progress: Math.min(100, Math.round((Number(uploadedSize) / Number(session.totalSize)) * 100)),
    };
  }

  async completeChunkedUpload(userId: string, sessionId: string) {
    const session = await prisma.uploadSession.findFirst({
      where: { id: sessionId, userId, status: "PENDING" },
    });
    if (!session) throw new NotFoundError("Upload session not found");

    const provider = getStorageProvider();
    const tempRead = await provider.read(session.storageKey);
    const chunks: Buffer[] = [];
    for await (const chunk of tempRead.stream) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    }
    const buffer = Buffer.concat(chunks);

    const sha256 = createHash("sha256").update(buffer).digest("hex");
    const finalKey = storageBlobKey(randomUUID());
    const stored = await provider.write(finalKey, buffer, buffer.length);
    await provider.delete(session.storageKey);

    const file = await prisma.$transaction(async (tx) => {
      const created = await tx.file.create({
        data: {
          name: session.fileName,
          folderId: session.folderId,
          ownerId: userId,
          storageKey: finalKey,
          mimeType: session.mimeType,
          extension: getExtension(session.fileName),
          sizeBytes: BigInt(stored.sizeBytes),
          sha256,
          createdById: userId,
          modifiedById: userId,
        },
      });

      await tx.fileVersion.create({
        data: {
          fileId: created.id,
          versionNumber: 1,
          storageKey: finalKey,
          sizeBytes: BigInt(stored.sizeBytes),
          sha256,
          createdById: userId,
        },
      });

      await tx.uploadSession.update({
        where: { id: sessionId },
        data: { status: "COMPLETE", uploadedSize: BigInt(stored.sizeBytes), sha256 },
      });

      await tx.user.update({
        where: { id: userId },
        data: { storageUsedBytes: { increment: BigInt(stored.sizeBytes) } },
      });

      return created;
    });

    await auditService.log({
      userId,
      action: "UPLOAD",
      resourceType: "FILE",
      resourceId: file.id,
      newValue: { name: session.fileName, chunked: true },
    });

    return { ...file, sizeBytes: Number(file.sizeBytes) };
  }

  private async uniqueCopyName(folderId: string, baseName: string): Promise<string> {
    let candidate = `Copy of ${baseName}`;
    let counter = 1;
    while (
      await prisma.file.findFirst({
        where: { folderId, name: candidate, deletedAt: null },
      })
    ) {
      counter += 1;
      candidate = `Copy (${counter}) of ${baseName}`;
    }
    return candidate;
  }
}

export const fileService = new FileService();
