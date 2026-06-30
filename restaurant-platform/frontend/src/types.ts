export type Role = "USER" | "ADMIN";

export type OrderStatus =
  | "PENDING"
  | "CONFIRMED"
  | "PREPARING"
  | "READY"
  | "DELIVERED"
  | "CANCELLED";

export type DiscountType = "PERCENTAGE" | "FIXED";

export interface User {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  role: Role;
  createdAt: string;
}

export interface AuthResponse {
  user: User;
  token: string;
}

export interface Category {
  id: number;
  name: string;
  sortOrder: number;
  products?: Product[];
}

export interface Product {
  id: number;
  name: string;
  description: string | null;
  price: number | string;
  imageUrl: string;
  isAvailable: boolean;
  isFeatured: boolean;
  categoryId: number;
  category?: { id: number; name: string };
}

export interface Discount {
  id: number;
  code: string;
  description: string | null;
  type: DiscountType;
  value: number | string;
  minOrder: number | string;
  isActive: boolean;
  startsAt: string | null;
  expiresAt: string | null;
  label?: string;
  usageCount?: number;
}

export interface DiscountValidation {
  code: string;
  type: DiscountType;
  value: number;
  discountAmount: number;
  totalAfterDiscount: number;
}

export interface OrderItem {
  id: number;
  productId: number;
  quantity: number;
  price: number | string;
  product?: { id: number; name: string; imageUrl?: string };
}

export interface Order {
  id: number;
  userId: number | null;
  guestName: string | null;
  guestEmail: string | null;
  guestPhone: string | null;
  status: OrderStatus;
  subtotal: number | string;
  discountAmount: number | string;
  totalAmount: number | string;
  discountCode: string | null;
  notes: string | null;
  createdAt: string;
  items: OrderItem[];
  user?: { id: number; name: string; email: string } | null;
  discount?: { id: number; code: string; type?: DiscountType; value?: number | string } | null;
}

export interface DashboardStats {
  totalOrders: number;
  pendingOrders: number;
  activeProducts: number;
  totalUsers: number;
  totalRevenue: number;
}

export interface AdminUser {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  role: Role;
  createdAt: string;
  orderCount: number;
}

export interface CartItem {
  productId: number;
  name: string;
  price: number;
  imageUrl: string;
  quantity: number;
}

export interface CreateOrderInput {
  items: { productId: number; quantity: number }[];
  guestName?: string;
  guestEmail?: string;
  guestPhone?: string;
  discountCode?: string;
  notes?: string;
}

export interface CreateProductInput {
  name: string;
  description?: string;
  price: number;
  imageUrl: string;
  categoryId: number;
  isAvailable?: boolean;
  isFeatured?: boolean;
}

export interface CreateDiscountInput {
  code: string;
  description?: string;
  type: DiscountType;
  value: number;
  minOrder?: number;
  isActive?: boolean;
  startsAt?: string | null;
  expiresAt?: string | null;
}

export type ContactQueryType =
  | "general"
  | "reservation"
  | "catering"
  | "feedback"
  | "order_issue";
