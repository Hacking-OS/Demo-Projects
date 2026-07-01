import type { FileItem, StorageProvider } from "./types";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:4000";

const requestJson = async <T>(input: RequestInfo, init?: RequestInit): Promise<T> => {
  const response = await fetch(input, init);
  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    const errorMessage = typeof payload.error === "string" ? payload.error : "Request failed.";
    throw new Error(errorMessage);
  }

  return payload as T;
};

export const listFiles = async (provider: StorageProvider): Promise<FileItem[]> => {
  const result = await requestJson<{ files: FileItem[] }>(`${API_BASE_URL}/api/files/${provider}`);
  return result.files;
};

export const uploadFile = async (provider: StorageProvider, file: File): Promise<void> => {
  const body = new FormData();
  body.append("file", file);

  await requestJson(`${API_BASE_URL}/api/files/${provider}/upload`, {
    method: "POST",
    body,
  });
};

export const getDownloadUrl = (provider: StorageProvider, idOrName: string): string => {
  if (provider === "local") {
    return `${API_BASE_URL}/api/files/local/download/${encodeURIComponent(idOrName)}`;
  }

  return `${API_BASE_URL}/api/files/google/download/${encodeURIComponent(idOrName)}`;
};
