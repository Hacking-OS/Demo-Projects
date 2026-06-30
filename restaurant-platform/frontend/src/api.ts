const TOKEN_KEY = "restaurant_platform_token";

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
  register: (body: { name: string; email: string; password: string; phone?: string }) =>
    request<import("./types").AuthResponse>("/auth/register", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  login: (body: { email: string; password: string }) =>
    request<import("./types").AuthResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  me: () => request<import("./types").User | null>("/auth/me"),

  getMenu: () => request<import("./types").Category[]>("/menu"),
  getFeatured: () => request<import("./types").Product[]>("/menu/featured"),
  getProducts: (params?: { categoryId?: number; search?: string }) => {
    const qs = new URLSearchParams();
    if (params?.categoryId) qs.set("categoryId", String(params.categoryId));
    if (params?.search) qs.set("search", params.search);
    const q = qs.toString();
    return request<import("./types").Product[]>(`/menu/products${q ? `?${q}` : ""}`);
  },

  getDiscounts: () => request<import("./types").Discount[]>("/discounts"),
  validateDiscount: (code: string, subtotal: number) =>
    request<import("./types").DiscountValidation>("/discounts/validate", {
      method: "POST",
      body: JSON.stringify({ code, subtotal }),
    }),

  createOrder: (body: import("./types").CreateOrderInput) =>
    request<import("./types").Order>("/orders", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  trackOrder: (id: number, phone?: string) => {
    const qs = phone ? `?phone=${encodeURIComponent(phone)}` : "";
    return request<import("./types").Order>(`/orders/track/${id}${qs}`);
  },

  getMyOrders: () => request<import("./types").Order[]>("/orders/my"),

  admin: {
    getStats: () => request<import("./types").DashboardStats>("/admin/stats"),
    getUsers: () => request<import("./types").AdminUser[]>("/admin/users"),
    getCategories: () => request<import("./types").Category[]>("/admin/categories"),
    createCategory: (body: { name: string; sortOrder?: number }) =>
      request<import("./types").Category>("/admin/categories", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    updateCategory: (id: number, body: { name?: string; sortOrder?: number }) =>
      request<import("./types").Category>(`/admin/categories/${id}`, {
        method: "PUT",
        body: JSON.stringify(body),
      }),
    deleteCategory: (id: number) =>
      request<void>(`/admin/categories/${id}`, { method: "DELETE" }),
    getProducts: (categoryId?: number) => {
      const q = categoryId ? `?categoryId=${categoryId}` : "";
      return request<import("./types").Product[]>(`/admin/products${q}`);
    },
    createProduct: (body: import("./types").CreateProductInput) =>
      request<import("./types").Product>("/admin/products", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    updateProduct: (id: number, body: Partial<import("./types").CreateProductInput>) =>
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
    getDiscounts: () => request<import("./types").Discount[]>("/admin/discounts"),
    createDiscount: (body: import("./types").CreateDiscountInput) =>
      request<import("./types").Discount>("/admin/discounts", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    updateDiscount: (id: number, body: Partial<import("./types").CreateDiscountInput>) =>
      request<import("./types").Discount>(`/admin/discounts/${id}`, {
        method: "PUT",
        body: JSON.stringify(body),
      }),
    deleteDiscount: (id: number) =>
      request<void>(`/admin/discounts/${id}`, { method: "DELETE" }),
  },
};
