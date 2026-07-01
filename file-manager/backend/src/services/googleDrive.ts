import { Readable } from "node:stream";
import { google } from "googleapis";
import { config } from "../config.js";
import type { FileRecord } from "../types.js";

const DRIVE_SCOPE = ["https://www.googleapis.com/auth/drive"];

const assertGoogleConfigured = (): void => {
  if (!config.googleClientEmail || !config.googlePrivateKey || !config.googleDriveFolderId) {
    throw new Error("Google Drive is not configured. Set GOOGLE_CLIENT_EMAIL, GOOGLE_PRIVATE_KEY, and GOOGLE_DRIVE_FOLDER_ID.");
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

export const listGoogleFiles = async (): Promise<FileRecord[]> => {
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
    provider: "google",
  }));
};

export const uploadGoogleFile = async (name: string, data: Buffer, mimeType: string): Promise<FileRecord> => {
  const drive = getDrive();

  const created = await drive.files.create({
    requestBody: {
      name,
      parents: [config.googleDriveFolderId],
    },
    media: {
      mimeType,
      body: Readable.from(data),
    },
    fields: "id, name, size, modifiedTime",
  });

  const file = created.data;
  return {
    id: file.id || "",
    name: file.name || name,
    size: Number(file.size || data.byteLength),
    updatedAt: file.modifiedTime || new Date().toISOString(),
    provider: "google",
  };
};

export const streamGoogleFile = async (fileId: string) => {
  const drive = getDrive();

  const meta = await drive.files.get({
    fileId,
    fields: "id, name, mimeType",
  });

  const content = await drive.files.get(
    { fileId, alt: "media" },
    { responseType: "stream" },
  );

  return {
    name: meta.data.name || "download",
    mimeType: meta.data.mimeType || "application/octet-stream",
    stream: content.data,
  };
};
