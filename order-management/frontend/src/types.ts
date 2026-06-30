export type Role = "USER" | "ADMIN";

export type OrderStatus =
  | "PENDING"
  | "CONFIRMED"
  | "SHIPPED"
  | "DELIVERED"
  | "CANCELLED";

export type StockStatus = "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK";

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
  createdAt?: string;
}

export interface SubCategory {
  id: number;
  name: string;
  categoryId: number;
}

export interface Category {
  id: number;
  name: string;
  subcategories: SubCategory[];
}

export interface Product {
  id: number;
  name: string;
  description: string | null;
  price: string;
  stock: number;
  imageUrl: string;
  categoryId: number;
  subCategoryId: number;
  category?: { id: number; name: string };
  subCategory?: { id: number; name: string };
  inStock: boolean;
  stockStatus: StockStatus;
  reviewCount?: number;
  orderCount?: number;
  averageRating?: number | null;
  reviews?: Review[];
  createdAt?: string;
}

export interface ProductFilters {
  categoryId?: number;
  subCategoryId?: number;
  minPrice?: number;
  maxPrice?: number;
  search?: string;
}

export interface Order {
  id: number;
  userId: number;
  status: OrderStatus;
  totalAmount: string;
  createdAt: string;
  items: OrderItem[];
  user?: { id: number; name: string; email: string };
}

export interface OrderItem {
  id: number;
  orderId: number;
  productId: number;
  quantity: number;
  price: string;
  product: { id: number; name: string; stock: number };
}

export interface Review {
  id: number;
  userId: number;
  productId: number;
  rating: number;
  comment: string | null;
  createdAt: string;
  user: { id: number; name: string };
}

export interface AuthResponse {
  user: User;
  token: string;
}

export interface CartItem {
  productId: number;
  name: string;
  price: number;
  quantity: number;
  stock: number;
  imageUrl?: string;
}

export interface DashboardStats {
  totalUsers: number;
  totalProducts: number;
  totalOrders: number;
  pendingOrders: number;
  outOfStock: number;
  lowStock: number;
}

export interface AdminUser {
  id: number;
  name: string;
  email: string;
  createdAt: string;
  orderCount: number;
  reviewCount: number;
}

export interface CreateProductInput {
  name: string;
  description?: string;
  price: number;
  stock: number;
  imageUrl: string;
  categoryId: number;
  subCategoryId: number;
}
