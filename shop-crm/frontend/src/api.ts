const TOKEN_KEY = "shop_crm_token";

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`/api${path}`, { ...options, headers });
  if (res.status === 204) return undefined as T;

  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data as T;
}

export const api = {
  register: (body: { name: string; email: string; password: string; shopName?: string }) =>
    request<import("./types").AuthResponse>("/auth/register", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  login: (body: { email: string; password: string }) =>
    request<import("./types").AuthResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  me: () => request<import("./types").User>("/auth/me"),

  getStats: () => request<import("./types").DashboardStats>("/dashboard/stats"),
  getDues: () => request<import("./types").Purchase[]>("/dashboard/dues"),

  getCustomers: (params?: { search?: string; hasDue?: boolean }) => {
    const qs = new URLSearchParams();
    if (params?.search) qs.set("search", params.search);
    if (params?.hasDue) qs.set("hasDue", "true");
    const q = qs.toString();
    return request<import("./types").CustomerListItem[]>(`/customers${q ? `?${q}` : ""}`);
  },

  getCustomer: (id: number) =>
    request<import("./types").CustomerDetail>(`/customers/${id}`),

  createCustomer: (body: import("./types").CreateCustomerInput) =>
    request<import("./types").CustomerListItem>("/customers", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  updateCustomer: (id: number, body: Partial<import("./types").CreateCustomerInput>) =>
    request<import("./types").CustomerListItem>(`/customers/${id}`, {
      method: "PUT",
      body: JSON.stringify(body),
    }),

  deleteCustomer: (id: number) =>
    request<void>(`/customers/${id}`, { method: "DELETE" }),

  getPurchases: (customerId?: number) => {
    const q = customerId ? `?customerId=${customerId}` : "";
    return request<import("./types").Purchase[]>(`/purchases${q}`);
  },

  createPurchase: (body: import("./types").CreatePurchaseInput) =>
    request<import("./types").Purchase>("/purchases", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  updatePurchase: (
    id: number,
    body: Partial<import("./types").CreatePurchaseInput>
  ) =>
    request<import("./types").Purchase>(`/purchases/${id}`, {
      method: "PUT",
      body: JSON.stringify(body),
    }),

  updatePurchaseStatus: (id: number, status: import("./types").PurchaseStatus) =>
    request<import("./types").Purchase>(`/purchases/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),

  recordPayment: (purchaseId: number, body: { amount: number; note?: string }) =>
    request<import("./types").Purchase>(`/purchases/${purchaseId}/payments`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  deletePurchase: (id: number) =>
    request<void>(`/purchases/${id}`, { method: "DELETE" }),

  getNotes: (customerId: number) =>
    request<import("./types").CustomerNote[]>(`/notes?customerId=${customerId}`),

  createNote: (body: { customerId: number; content: string }) =>
    request<import("./types").CustomerNote>("/notes", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  updateNote: (id: number, content: string) =>
    request<import("./types").CustomerNote>(`/notes/${id}`, {
      method: "PUT",
      body: JSON.stringify({ content }),
    }),

  deleteNote: (id: number) =>
    request<void>(`/notes/${id}`, { method: "DELETE" }),
};
