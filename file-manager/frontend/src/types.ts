export type StorageProvider = "local" | "google";

export type FileItem = {
  id: string;
  name: string;
  size: number;
  updatedAt: string;
  provider: StorageProvider;
};
