import type { StorageProviderType } from "@prisma/client";
import { config } from "../../config.js";
import type { IStorageProvider } from "./IStorageProvider.js";
import { googleDriveStorageProvider } from "./GoogleDriveStorageProvider.js";
import { localStorageProvider } from "./LocalStorageProvider.js";

const providers: Record<string, IStorageProvider> = {
  LOCAL: localStorageProvider,
  GOOGLE_DRIVE: googleDriveStorageProvider,
};

export function getStorageProvider(type?: StorageProviderType): IStorageProvider {
  const key = type ?? (config.defaultStorageProvider as StorageProviderType);
  const provider = providers[key];
  if (!provider) {
    return localStorageProvider;
  }
  return provider;
}

export async function ensureAllStorageProvidersReady(): Promise<void> {
  await localStorageProvider.ensureReady();
  if (config.googleClientEmail) {
    await googleDriveStorageProvider.ensureReady().catch(() => undefined);
  }
}
