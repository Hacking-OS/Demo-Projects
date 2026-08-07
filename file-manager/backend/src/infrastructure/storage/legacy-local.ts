import { promises as fs } from "node:fs";
import path from "node:path";
import { config } from "../../config.js";
import type { FileRecord } from "../../types.js";

const sanitizeName = (name: string): string => {
  const base = path.basename(name);
  return base.replace(/[^a-zA-Z0-9._-]/g, "_");
};

export const ensureLocalStorageDir = async (): Promise<void> => {
  await fs.mkdir(config.localStorageDir, { recursive: true });
};

export const listLocalFiles = async (): Promise<FileRecord[]> => {
  await ensureLocalStorageDir();
  const entries = await fs.readdir(config.localStorageDir, { withFileTypes: true });

  const files = await Promise.all(
    entries
      .filter((entry) => entry.isFile())
      .map(async (entry) => {
        const fullPath = path.join(config.localStorageDir, entry.name);
        const stat = await fs.stat(fullPath);
        return {
          id: entry.name,
          name: entry.name,
          size: stat.size,
          updatedAt: stat.mtime.toISOString(),
          provider: "local" as const,
        };
      }),
  );

  return files.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
};

export const saveLocalFile = async (name: string, data: Buffer): Promise<FileRecord> => {
  await ensureLocalStorageDir();
  const safeName = sanitizeName(name);
  const target = path.join(config.localStorageDir, safeName);
  await fs.writeFile(target, data);
  const stat = await fs.stat(target);

  return {
    id: safeName,
    name: safeName,
    size: stat.size,
    updatedAt: stat.mtime.toISOString(),
    provider: "local",
  };
};

export const resolveLocalFilePath = async (name: string): Promise<string> => {
  const safeName = sanitizeName(name);
  const target = path.join(config.localStorageDir, safeName);
  await fs.access(target);
  return target;
};
