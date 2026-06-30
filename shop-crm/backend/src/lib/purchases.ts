import { PurchaseStatus } from "@prisma/client";

export function balanceDue(total: number | string | { toString(): string }, paid: number | string | { toString(): string }): number {
  return Math.max(0, Number(total) - Number(paid));
}

export function isOverdue(dueDate: Date | null | undefined, total: number, paid: number): boolean {
  if (!dueDate) return false;
  return balanceDue(total, paid) > 0 && new Date(dueDate) < new Date();
}

export function computePurchaseStatus(
  total: number,
  paid: number,
  dueDate: Date | null | undefined
): PurchaseStatus {
  const due = balanceDue(total, paid);
  if (due <= 0) return "PAID";
  if (isOverdue(dueDate, total, paid)) return "OVERDUE";
  if (paid > 0) return "PARTIAL";
  return "PENDING";
}

const LOCKED_STATUSES: PurchaseStatus[] = ["CANCELLED", "WRITTEN_OFF"];

export function shouldAutoSyncStatus(status: PurchaseStatus): boolean {
  return !LOCKED_STATUSES.includes(status);
}

export function mapPurchase<
  T extends {
    totalAmount: unknown;
    paidAmount: unknown;
    dueDate: Date | null;
    status: PurchaseStatus;
  }
>(p: T) {
  const total = Number(p.totalAmount);
  const paid = Number(p.paidAmount);
  const due = balanceDue(total, paid);
  const overdue =
    p.status !== "CANCELLED" &&
    p.status !== "WRITTEN_OFF" &&
    isOverdue(p.dueDate, total, paid);

  return {
    ...p,
    totalAmount: total,
    paidAmount: paid,
    balanceDue: LOCKED_STATUSES.includes(p.status) ? 0 : due,
    status: p.status,
    isOverdue: overdue,
  };
}

export const PURCHASE_STATUSES: PurchaseStatus[] = [
  "PENDING",
  "PARTIAL",
  "PAID",
  "OVERDUE",
  "CANCELLED",
  "WRITTEN_OFF",
];
