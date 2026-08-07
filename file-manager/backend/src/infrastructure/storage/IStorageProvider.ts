import type { Readable } from "node:stream";
import type { StorageProviderType } from "@prisma/client";

export interface StorageWriteResult {
  storageKey: string;
  sizeBytes: number;
  sha256: string;
}

export interface StorageReadResult {
  stream: Readable;
  sizeBytes: number;
  mimeType: string;
}

export interface IStorageProvider {
  readonly type: StorageProviderType;
  ensureReady(): Promise<void>;
  write(key: string, data: Buffer | Readable, expectedSize?: number): Promise<StorageWriteResult>;
  appendChunk(key: string, chunk: Buffer, offset: number): Promise<void>;
  read(key: string): Promise<StorageReadResult>;
  delete(key: string): Promise<void>;
  exists(key: string): Promise<boolean>;
}
