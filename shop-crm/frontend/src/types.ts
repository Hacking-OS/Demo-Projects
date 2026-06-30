export interface User {
  id: number;
  name: string;
  email: string;
  shopName: string | null;
  createdAt: string;
}

export interface AuthResponse {
  user: User;
  token: string;
}

export type PurchaseStatus =
  | "PAID"
  | "PARTIAL"
  | "OVERDUE"
  | "PENDING"
  | "CANCELLED"
  | "WRITTEN_OFF";

export interface Payment {
  id: number;
  purchaseId: number;
  amount: number | string;
  paidAt: string;
  note: string | null;
}

export interface Purchase {
  id: number;
  customerId: number;
  description: string;
  totalAmount: number;
  paidAmount: number;
  balanceDue: number;
  status: PurchaseStatus;
  isOverdue: boolean;
  purchaseDate: string;
  dueDate: string | null;
  createdAt: string;
  customer?: { id: number; name: string; phone: string };
  payments?: Payment[];
}

export interface CustomerNote {
  id: number;
  customerId: number;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerListItem {
  id: number;
  name: string;
  phone: string;
  email: string | null;
  address: string | null;
  createdAt: string;
  updatedAt: string;
  purchaseCount: number;
  noteCount: number;
  totalSpent: number;
  totalDue: number;
}

export interface CustomerDetail extends CustomerListItem {
  purchases: Purchase[];
  notes: CustomerNote[];
  summary: {
    totalPurchases: number;
    totalSpent: number;
    totalDue: number;
  };
}

export interface DashboardStats {
  customerCount: number;
  purchaseCount: number;
  totalSales: number;
  totalCollected: number;
  totalOutstanding: number;
  overdueCount: number;
  overdueAmount: number;
}

export interface CreateCustomerInput {
  name: string;
  phone: string;
  email?: string;
  address?: string;
}

export interface CreatePurchaseInput {
  customerId: number;
  description: string;
  totalAmount: number;
  paidAmount?: number;
  purchaseDate?: string;
  dueDate?: string | null;
}
