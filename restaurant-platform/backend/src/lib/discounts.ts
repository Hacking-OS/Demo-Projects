import { Discount } from "@prisma/client";

export function calcDiscountAmount(
  subtotal: number,
  discount: Pick<Discount, "type" | "value" | "minOrder">
): number {
  if (subtotal < Number(discount.minOrder)) return 0;
  if (discount.type === "PERCENTAGE") {
    return Math.min(subtotal, (subtotal * Number(discount.value)) / 100);
  }
  return Math.min(subtotal, Number(discount.value));
}

export function isDiscountValid(
  discount: Discount,
  subtotal: number
): string | null {
  if (!discount.isActive) return "Discount code is inactive";
  const now = new Date();
  if (discount.startsAt && now < discount.startsAt) return "Discount not yet active";
  if (discount.expiresAt && now > discount.expiresAt) return "Discount has expired";
  if (subtotal < Number(discount.minOrder)) {
    return `Minimum order $${Number(discount.minOrder).toFixed(2)} required`;
  }
  return null;
}
