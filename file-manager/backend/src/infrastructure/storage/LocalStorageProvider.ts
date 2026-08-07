import { createHash } from "node:crypto";
import { createReadStream, promises as fs } from "node:fs";
import path from "node:path";
import { pipeline } from "node:stream/promises";
import { Readable } from "node:stream";
import { config } from "../../config.js";
import type { IStorageProvider, StorageReadResult, StorageWriteResult } from "./IStorageProvider.js";

const sanitizeKey = (key: string): string => {
  const normalized = key.replace(/\\/g, "/").replace(/^\/+/, "");
  if (normalized.includes("..")) {
    throw new Error("Invalid storage key");
  }
  return normalized;
};

const resolvePath = (key: string): string => {
  const safeKey = sanitizeKey(key);
  const fullPath = path.resolve(config.localStorageDir, safeKey);
  const root = path.resolve(config.localStorageDir);
  if (!fullPath.startsWith(root + path.sep) && fullPath !== root) {
    throw new Error("Path traversal detected");
  }
  return fullPath;
};

async function computeSha256FromFile(filePath: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const hash = createHash("sha256");
    const stream = createReadStream(filePath);
    stream.on("data", (chunk) => hash.update(chunk));
    stream.on("end", () => resolve(hash.digest("hex")));
    stream.on("error", reject);
  });
}

export class LocalStorageProvider implements IStorageProvider {
  readonly type = "LOCAL" as const;

  async ensureReady(): Promise<void> {
    await fs.mkdir(config.localStorageDir, { recursive: true });
    await fs.mkdir(path.join(config.localStorageDir, "chunks"), { recursive: true });
    await fs.mkdir(path.join(config.localStorageDir, "blobs"), { recursive: true });
  }

  async write(
    key: string,
    data: Buffer | Readable,
    expectedSize?: number,
  ): Promise<StorageWriteResult> {
    const target = resolvePath(key);
    await fs.mkdir(path.dirname(target), { recursive: true });

    if (Buffer.isBuffer(data)) {
      await fs.writeFile(target, data);
    } else {
      await pipeline(data, (await import("node:fs")).createWriteStream(target));
    }

    const stat = await fs.stat(target);
    const sha256 = await computeSha256FromFile(target);

    return {
      storageKey: key,
      sizeBytes: expectedSize ?? stat.size,
      sha256,
    };
  }

  async appendChunk(key: string, chunk: Buffer, offset: number): Promise<void> {
    const target = resolvePath(key);
    await fs.mkdir(path.dirname(target), { recursive: true });

    const handle = await fs.open(target, "r+").catch(async () => {
      await fs.writeFile(target, Buffer.alloc(0));
      return fs.open(target, "r+");
    });

    try {
      await handle.write(chunk, 0, chunk.length, offset);
    } finally {
      await handle.close();
    }
  }

  async read(key: string): Promise<StorageReadResult> {
    const target = resolvePath(key);
    await fs.access(target);
    const stat = await fs.stat(target);
    return {
      stream: createReadStream(target),
      sizeBytes: stat.size,
      mimeType: "application/octet-stream",
    };
  }

  async delete(key: string): Promise<void> {
    const target = resolvePath(key);
    await fs.unlink(target).catch(() => undefined);
  }

  async exists(key: string): Promise<boolean> {
    try {
      await fs.access(resolvePath(key));
      return true;
    } catch {
      return false;
    }
  }
}

export const localStorageProvider = new LocalStorageProvider();

// Legacy helpers for backward compatibility shim
export const ensureLocalStorageDir = (): Promise<void> => localStorageProvider.ensureReady();
