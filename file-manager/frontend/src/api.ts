import type {
  AdminDashboard,
  AuthTokens,
  Folder,
  FolderContents,
  RecycleBinContents,
  User,
} from "./types";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:4000";

interface ApiResponse<T> {
  data: T;
  error: string | null;
  meta?: Record<string, unknown>;
}

function getTokens(): AuthTokens | null {
  const raw = localStorage.getItem("auth_tokens");
  return raw ? (JSON.parse(raw) as AuthTokens) : null;
}

function setTokens(tokens: AuthTokens | null): void {
  if (tokens) {
    localStorage.setItem("auth_tokens", JSON.stringify(tokens));
  } else {
    localStorage.removeItem("auth_tokens");
  }
}

async function refreshAccessToken(): Promise<string | null> {
  const tokens = getTokens();
  if (!tokens?.refreshToken) return null;

  try {
    const res = await fetch(`${API_BASE_URL}/api/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken: tokens.refreshToken }),
    });
    const payload = (await res.json()) as ApiResponse<AuthTokens>;
    if (!res.ok || !payload.data) return null;

    const next = {
      accessToken: payload.data.accessToken,
      refreshToken: payload.data.refreshToken,
    };
    setTokens(next);
    return next.accessToken;
  } catch {
    return null;
  }
}

async function request<T>(path: string, init: RequestInit = {}, retry = true): Promise<T> {
  const tokens = getTokens();
  const headers = new Headers(init.headers);

  if (tokens?.accessToken) {
    headers.set("Authorization", `Bearer ${tokens.accessToken}`);
  }

  if (!(init.body instanceof FormData) && !headers.has("Content-Type") && init.body) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${API_BASE_URL}${path}`, { ...init, headers });
  const payload = (await response.json().catch(() => ({ data: null, error: "Invalid response" }))) as ApiResponse<T>;

  if (response.status === 401 && retry) {
    const newToken = await refreshAccessToken();
    if (newToken) {
      return request(path, init, false);
    }
    setTokens(null);
    throw new Error("Session expired. Please login again.");
  }

  if (!response.ok) {
    throw new Error(payload.error || "Request failed");
  }

  return payload.data;
}

export const authApi = {
  login: async (email: string, password: string) => {
    const data = await request<{ user: User } & AuthTokens>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    setTokens({ accessToken: data.accessToken, refreshToken: data.refreshToken });
    return data.user;
  },
  register: async (name: string, email: string, password: string) => {
    const data = await request<{ user: User } & AuthTokens>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ name, email, password }),
    });
    setTokens({ accessToken: data.accessToken, refreshToken: data.refreshToken });
    return data.user;
  },
  logout: async () => {
    const tokens = getTokens();
    if (tokens?.refreshToken) {
      await request("/api/auth/logout", {
        method: "POST",
        body: JSON.stringify({ refreshToken: tokens.refreshToken }),
      }).catch(() => undefined);
    }
    setTokens(null);
  },
  me: () => request<User>("/api/auth/me"),
  clearTokens: () => setTokens(null),
  hasTokens: () => !!getTokens()?.accessToken,
};

export const folderApi = {
  getTree: () => request<Folder[]>("/api/folders/tree"),
  getRoot: () => request<Folder>("/api/folders/root"),
  getChildren: (folderId: string, params?: Record<string, string>) => {
    const qs = params ? `?${new URLSearchParams(params)}` : "";
    return request<FolderContents>(`/api/folders/${folderId}/children${qs}`);
  },
  create: (name: string, parentId?: string | null) =>
    request<Folder>("/api/folders", {
      method: "POST",
      body: JSON.stringify({ name, parentId: parentId ?? null }),
    }),
  rename: (id: string, name: string) =>
    request<Folder>(`/api/folders/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ name }),
    }),
  delete: (id: string) =>
    request<{ deleted: boolean }>(`/api/folders/${id}`, { method: "DELETE" }),
};

export const fileApi = {
  upload: async (folderId: string, files: File[], onProgress?: (pct: number) => void) => {
    const body = new FormData();
    body.append("folderId", folderId);
    for (const file of files) {
      body.append("files", file);
    }

    const tokens = getTokens();
    const xhr = new XMLHttpRequest();

    return new Promise<unknown[]>((resolve, reject) => {
      xhr.upload.addEventListener("progress", (e) => {
        if (e.lengthComputable && onProgress) {
          onProgress(Math.round((e.loaded / e.total) * 100));
        }
      });
      xhr.addEventListener("load", () => {
        try {
          const payload = JSON.parse(xhr.responseText) as ApiResponse<unknown[]>;
          if (xhr.status >= 400) reject(new Error(payload.error || "Upload failed"));
          else resolve(payload.data);
        } catch {
          reject(new Error("Upload failed"));
        }
      });
      xhr.addEventListener("error", () => reject(new Error("Upload failed")));
      xhr.open("POST", `${API_BASE_URL}/api/files/upload`);
      if (tokens?.accessToken) xhr.setRequestHeader("Authorization", `Bearer ${tokens.accessToken}`);
      xhr.send(body);
    });
  },
  downloadUrl: (fileId: string) => {
    const tokens = getTokens();
    return `${API_BASE_URL}/api/files/${fileId}/download?token=${tokens?.accessToken ?? ""}`;
  },
  download: async (fileId: string, fileName: string) => {
    const tokens = getTokens();
    const res = await fetch(`${API_BASE_URL}/api/files/${fileId}/download`, {
      headers: tokens?.accessToken ? { Authorization: `Bearer ${tokens.accessToken}` } : {},
    });
    if (!res.ok) throw new Error("Download failed");
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);
  },
  rename: (id: string, name: string) =>
    request(`/api/files/${id}`, { method: "PATCH", body: JSON.stringify({ name }) }),
  move: (id: string, folderId: string) =>
    request(`/api/files/${id}/move`, { method: "POST", body: JSON.stringify({ folderId }) }),
  copy: (id: string, targetFolderId?: string) =>
    request(`/api/files/${id}/copy`, {
      method: "POST",
      body: JSON.stringify({ targetFolderId }),
    }),
  duplicate: (id: string) => request(`/api/files/${id}/duplicate`, { method: "POST" }),
  delete: (id: string) => request(`/api/files/${id}`, { method: "DELETE" }),
  bulk: (fileIds: string[], action: "delete" | "move" | "copy", targetFolderId?: string) =>
    request("/api/files/bulk", {
      method: "POST",
      body: JSON.stringify({ fileIds, action, targetFolderId }),
    }),
};

export const recycleBinApi = {
  list: (page = 1) => request<RecycleBinContents>(`/api/recycle-bin?page=${page}`),
  restore: (resourceType: "file" | "folder", resourceIds: string[]) =>
    request("/api/recycle-bin/restore", {
      method: "POST",
      body: JSON.stringify({ resourceType, resourceIds }),
    }),
  permanentDelete: (resourceType: "file" | "folder", id: string) =>
    request(`/api/recycle-bin/${resourceType}/${id}`, { method: "DELETE" }),
};

export const adminApi = {
  dashboard: () => request<AdminDashboard>("/api/admin/dashboard"),
  users: () => request<unknown[]>("/api/admin/users"),
  auditLogs: (page = 1) => request<unknown[]>(`/api/admin/audit-logs?page=${page}`),
};
