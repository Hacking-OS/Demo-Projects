import { Router, Response } from "express";
import prisma from "../lib/prisma";
import { calcDiscountAmount, isDiscountValid } from "../lib/discounts";

const router = Router();

router.get("/", async (_req, res: Response) => {
  try {
    const now = new Date();
    const discounts = await prisma.discount.findMany({
      where: {
        isActive: true,
        OR: [{ startsAt: null }, { startsAt: { lte: now } }],
        AND: [{ OR: [{ expiresAt: null }, { expiresAt: { gte: now } }] }],
      },
      orderBy: { createdAt: "desc" },
    });
    res.json(
      discounts.map((d) => ({
        ...d,
        label:
          d.type === "PERCENTAGE"
            ? `${Number(d.value)}% off`
            : `$${Number(d.value)} off`,
      }))
    );
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch discounts" });
  }
});

router.post("/validate", async (req, res: Response) => {
  try {
    const { code, subtotal } = req.body;
    if (!code?.trim()) {
      res.status(400).json({ error: "Discount code required" });
      return;
    }
    const discount = await prisma.discount.findUnique({
      where: { code: code.trim().toUpperCase() },
    });
    if (!discount) {
      res.status(404).json({ error: "Invalid discount code" });
      return;
    }
    const errMsg = isDiscountValid(discount, Number(subtotal ?? 0));
    if (errMsg) {
      res.status(400).json({ error: errMsg });
      return;
    }
    const amount = calcDiscountAmount(Number(subtotal), discount);
    res.json({
      code: discount.code,
      type: discount.type,
      value: Number(discount.value),
      discountAmount: amount,
      totalAfterDiscount: Number(subtotal) - amount,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Validation failed" });
  }
});

export default router;
