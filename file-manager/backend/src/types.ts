export type StorageProvider = "local" | "google";

export type FileRecord = {
  id: string;
  name: string;
  size: number;
  updatedAt: string;
  provider: StorageProvider;
};
