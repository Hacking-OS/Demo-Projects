import { Readable } from "node:stream";
import { google } from "googleapis";
import { config } from "../../config.js";
import type { IStorageProvider, StorageReadResult, StorageWriteResult } from "./IStorageProvider.js";

const DRIVE_SCOPE = ["https://www.googleapis.com/auth/drive"];

const assertGoogleConfigured = (): void => {
  if (!config.googleClientEmail || !config.googlePrivateKey || !config.googleDriveFolderId) {
    throw new Error(
      "Google Drive is not configured. Set GOOGLE_CLIENT_EMAIL, GOOGLE_PRIVATE_KEY, and GOOGLE_DRIVE_FOLDER_ID.",
    );
  }
};

const getDrive = () => {
  assertGoogleConfigured();
  const auth = new google.auth.JWT({
    email: config.googleClientEmail,
    key: config.googlePrivateKey,
    scopes: DRIVE_SCOPE,
  });
  return google.drive({ version: "v3", auth });
};

export class GoogleDriveStorageProvider implements IStorageProvider {
  readonly type = "GOOGLE_DRIVE" as const;

  async ensureReady(): Promise<void> {
    assertGoogleConfigured();
  }

  async write(
    key: string,
    data: Buffer | Readable,
    expectedSize?: number,
  ): Promise<StorageWriteResult> {
    const drive = getDrive();
    const buffer = Buffer.isBuffer(data) ? data : await streamToBuffer(data);

    const created = await drive.files.create({
      requestBody: {
        name: key,
        parents: [config.googleDriveFolderId],
      },
      media: {
        mimeType: "application/octet-stream",
        body: Readable.from(buffer),
      },
      fields: "id, name, size",
    });

    const { createHash } = await import("node:crypto");
    const sha256 = createHash("sha256").update(buffer).digest("hex");

    return {
      storageKey: created.data.id || key,
      sizeBytes: expectedSize ?? Number(created.data.size ?? buffer.length),
      sha256,
    };
  }

  async appendChunk(_key: string, _chunk: Buffer, _offset: number): Promise<void> {
    throw new Error("Chunked append not supported for Google Drive in MVP");
  }

  async read(key: string): Promise<StorageReadResult> {
    const drive = getDrive();
    const meta = await drive.files.get({ fileId: key, fields: "id, name, mimeType, size" });
    const content = await drive.files.get(
      { fileId: key, alt: "media" },
      { responseType: "stream" },
    );

    return {
      stream: content.data as Readable,
      sizeBytes: Number(meta.data.size ?? 0),
      mimeType: meta.data.mimeType || "application/octet-stream",
    };
  }

  async delete(key: string): Promise<void> {
    const drive = getDrive();
    await drive.files.delete({ fileId: key });
  }

  async exists(key: string): Promise<boolean> {
    try {
      const drive = getDrive();
      await drive.files.get({ fileId: key, fields: "id" });
      return true;
    } catch {
      return false;
    }
  }
}

async function streamToBuffer(stream: Readable): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const chunk of stream) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
}

export const googleDriveStorageProvider = new GoogleDriveStorageProvider();

// Legacy exports for compatibility shim
export const listGoogleFiles = async () => {
  const drive = getDrive();
  const result = await drive.files.list({
    q: `'${config.googleDriveFolderId}' in parents and trashed = false`,
    fields: "files(id, name, size, modifiedTime)",
    pageSize: 100,
    orderBy: "modifiedTime desc",
  });
  return (result.data.files || []).map((file) => ({
    id: file.id || "",
    name: file.name || "unnamed",
    size: Number(file.size || 0),
    updatedAt: file.modifiedTime || new Date(0).toISOString(),
    provider: "google" as const,
  }));
};

export const uploadGoogleFile = async (name: string, data: Buffer, mimeType: string) => {
  const provider = new GoogleDriveStorageProvider();
  const result = await provider.write(name, data);
  return {
    id: result.storageKey,
    name,
    size: result.sizeBytes,
    updatedAt: new Date().toISOString(),
    provider: "google" as const,
  };
};

export const streamGoogleFile = async (fileId: string) => {
  const provider = new GoogleDriveStorageProvider();
  const result = await provider.read(fileId);
  return {
    name: fileId,
    mimeType: result.mimeType,
    stream: result.stream,
  };
};
