import { ProductFilters } from "./types";

const TOKEN_KEY = "order_mgmt_token";

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}

function buildQuery(filters?: ProductFilters): string {
  if (!filters) return "";
  const params = new URLSearchParams();
  if (filters.categoryId) params.set("categoryId", String(filters.categoryId));
  if (filters.subCategoryId) params.set("subCategoryId", String(filters.subCategoryId));
  if (filters.minPrice != null) params.set("minPrice", String(filters.minPrice));
  if (filters.maxPrice != null) params.set("maxPrice", String(filters.maxPrice));
  if (filters.search) params.set("search", filters.search);
  const qs = params.toString();
  return qs ? `?${qs}` : "";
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
  register: (body: { name: string; email: string; password: string }) =>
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

  getCategories: () => request<import("./types").Category[]>("/categories"),

  getProducts: (filters?: ProductFilters) =>
    request<import("./types").Product[]>(`/products${buildQuery(filters)}`),

  getProduct: (id: number) => request<import("./types").Product>(`/products/${id}`),

  getOrders: () => request<import("./types").Order[]>("/orders"),
  createOrder: (items: { productId: number; quantity: number }[]) =>
    request<import("./types").Order>("/orders", {
      method: "POST",
      body: JSON.stringify({ items }),
    }),
  cancelOrder: (id: number) =>
    request<void>(`/orders/${id}`, { method: "DELETE" }),

  getReviews: (productId: number) =>
    request<import("./types").Review[]>(`/reviews/product/${productId}`),
  saveReview: (body: { productId: number; rating: number; comment?: string }) =>
    request<import("./types").Review>("/reviews", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  deleteReview: (id: number) =>
    request<void>(`/reviews/${id}`, { method: "DELETE" }),

  admin: {
    getStats: () => request<import("./types").DashboardStats>("/admin/stats"),
    getUsers: () => request<import("./types").AdminUser[]>("/admin/users"),
    getProducts: (filters?: ProductFilters) =>
      request<import("./types").Product[]>(`/admin/products${buildQuery(filters)}`),
    createProduct: (body: import("./types").CreateProductInput) =>
      request<import("./types").Product>("/admin/products", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    updateProduct: (
      id: number,
      body: Partial<import("./types").CreateProductInput>
    ) =>
      request<import("./types").Product>(`/admin/products/${id}`, {
        method: "PUT",
        body: JSON.stringify(body),
      }),
    deleteProduct: (id: number) =>
      request<void>(`/admin/products/${id}`, { method: "DELETE" }),
    getOrders: () => request<import("./types").Order[]>("/admin/orders"),
    updateOrderStatus: (id: number, status: import("./types").OrderStatus) =>
      request<import("./types").Order>(`/admin/orders/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      }),
    deleteOrder: (id: number) =>
      request<void>(`/admin/orders/${id}`, { method: "DELETE" }),
  },
};
