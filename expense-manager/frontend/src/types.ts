export type TransactionType = "CREDIT" | "DEBIT";

export interface User {
  id: number;
  name: string;
  email: string;
  createdAt?: string;
}

export interface Category {
  id: number;
  name: string;
  type: TransactionType;
  isDefault: boolean;
  userId: number | null;
}

export interface Transaction {
  id: number;
  amount: string;
  type: TransactionType;
  description: string | null;
  date: string;
  categoryId: number;
  category: { id: number; name: string; type: TransactionType };
}

export interface Summary {
  totalCredit: number;
  totalDebit: number;
  balance: number;
}

export interface AuthResponse {
  user: User;
  token: string;
}
