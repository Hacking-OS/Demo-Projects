export type StorageProvider = "local" | "google";

export interface FileRecord {
  id: string;
  name: string;
  size: number;
  updatedAt: string;
  provider: StorageProvider;
}
