const TOKEN_KEY = "expense_manager_token";

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`/api${path}`, { ...options, headers });

  if (res.status === 204) {
    return undefined as T;
  }

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(data.error || "Request failed");
  }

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

  getCategories: (type?: import("./types").TransactionType) =>
    request<import("./types").Category[]>(
      `/categories${type ? `?type=${type}` : ""}`
    ),

  createCategory: (body: { name: string; type: import("./types").TransactionType }) =>
    request<import("./types").Category>("/categories", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  deleteCategory: (id: number) =>
    request<void>(`/categories/${id}`, { method: "DELETE" }),

  getTransactions: (type?: import("./types").TransactionType) =>
    request<import("./types").Transaction[]>(
      `/transactions${type ? `?type=${type}` : ""}`
    ),

  getSummary: () => request<import("./types").Summary>("/transactions/summary"),

  createTransaction: (body: {
    amount: number;
    type: import("./types").TransactionType;
    categoryId: number;
    description?: string;
    date?: string;
  }) =>
    request<import("./types").Transaction>("/transactions", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  deleteTransaction: (id: number) =>
    request<void>(`/transactions/${id}`, { method: "DELETE" }),
};
