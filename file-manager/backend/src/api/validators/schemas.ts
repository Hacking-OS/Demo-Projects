import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().email().max(255),
  password: z.string().min(8),
});

export const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(1),
});

export const createFolderSchema = z.object({
  name: z.string().trim().min(1).max(255),
  parentId: z.string().uuid().nullable().optional(),
});

export const renameFolderSchema = z.object({
  name: z.string().trim().min(1).max(255),
});

export const renameFileSchema = z.object({
  name: z.string().trim().min(1).max(255),
});

export const moveFileSchema = z.object({
  folderId: z.string().uuid(),
});

export const bulkFileSchema = z.object({
  fileIds: z.array(z.string().uuid()).min(1),
  action: z.enum(["delete", "move", "copy"]),
  targetFolderId: z.string().uuid().optional(),
});

export const restoreSchema = z.object({
  resourceType: z.enum(["file", "folder"]),
  resourceIds: z.array(z.string().uuid()).min(1),
});

export const chunkInitSchema = z.object({
  fileName: z.string().trim().min(1).max(255),
  folderId: z.string().uuid(),
  mimeType: z.string().max(255).default("application/octet-stream"),
  totalSize: z.number().int().positive(),
  totalChunks: z.number().int().positive(),
});

export const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(50),
  sortBy: z.enum(["name", "updatedAt", "sizeBytes"]).default("name"),
  sortOrder: z.enum(["asc", "desc"]).default("asc"),
  extension: z.string().optional(),
  search: z.string().optional(),
});

export function getExtension(fileName: string): string | null {
  const idx = fileName.lastIndexOf(".");
  if (idx <= 0) return null;
  return fileName.slice(idx + 1).toLowerCase();
}
