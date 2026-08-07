export interface User {
  id: string;
  email: string;
  name: string;
  role: string;
  status: string;
  storageQuotaBytes: number;
  storageUsedBytes: number;
  timezone: string;
  language: string;
  darkMode: boolean;
  department: string | null;
  createdAt: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface Folder {
  id: string;
  name: string;
  parentId: string | null;
  path: string;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
}

export interface FileRecord {
  id: string;
  name: string;
  folderId: string;
  ownerId: string;
  mimeType: string;
  extension: string | null;
  sizeBytes: number;
  sha256: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
}

export interface FolderContents {
  folders: Folder[];
  files: FileRecord[];
  breadcrumbs: { id: string; name: string }[];
  meta: {
    page: number;
    pageSize: number;
    total: number;
    folderTotal: number;
    fileTotal: number;
  };
}

export interface RecycleBinContents {
  files: FileRecord[];
  folders: Folder[];
  meta: {
    page: number;
    pageSize: number;
    total: number;
  };
}

export interface AdminDashboard {
  userCount: number;
  fileCount: number;
  folderCount: number;
  totalStorageBytes: number;
  failedLogins24h: number;
  recentAudits: unknown[];
}

export type ViewMode = "list" | "grid";
