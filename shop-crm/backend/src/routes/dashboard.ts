import { Router, Response } from "express";
import prisma from "../lib/prisma";
import { balanceDue, mapPurchase } from "../lib/purchases";
import { authMiddleware, AuthRequest } from "../middleware/auth";

const router = Router();
router.use(authMiddleware);

router.get("/stats", async (_req, res: Response) => {
  try {
    const [customerCount, purchases, overduePurchases] = await Promise.all([
      prisma.customer.count(),
      prisma.purchase.findMany({
        where: { status: { notIn: ["CANCELLED", "WRITTEN_OFF"] } },
        select: { totalAmount: true, paidAmount: true, dueDate: true, status: true },
      }),
      prisma.purchase.findMany({
        where: {
          dueDate: { lt: new Date() },
          status: { notIn: ["CANCELLED", "WRITTEN_OFF", "PAID"] },
        },
        select: { totalAmount: true, paidAmount: true, dueDate: true, status: true },
      }),
    ]);

    let totalOutstanding = 0;
    let overdueAmount = 0;
    let overdueCount = 0;

    for (const p of purchases) {
      const due = balanceDue(p.totalAmount, p.paidAmount);
      totalOutstanding += due;
    }

    for (const p of overduePurchases) {
      const due = balanceDue(p.totalAmount, p.paidAmount);
      if (due > 0) {
        overdueAmount += due;
        overdueCount += 1;
      }
    }

    const totalSales = purchases.reduce((s, p) => s + Number(p.totalAmount), 0);
    const totalCollected = purchases.reduce((s, p) => s + Number(p.paidAmount), 0);

    res.json({
      customerCount,
      purchaseCount: purchases.length,
      totalSales,
      totalCollected,
      totalOutstanding,
      overdueCount,
      overdueAmount,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch stats" });
  }
});

router.get("/dues", async (_req, res: Response) => {
  try {
    const purchases = await prisma.purchase.findMany({
      where: { status: { notIn: ["CANCELLED", "WRITTEN_OFF"] } },
      include: {
        customer: { select: { id: true, name: true, phone: true } },
        payments: { orderBy: { paidAt: "desc" }, take: 1 },
      },
      orderBy: [{ dueDate: "asc" }, { purchaseDate: "desc" }],
    });

    const withBalance = purchases
      .map(mapPurchase)
      .filter((p) => p.balanceDue > 0)
      .sort((a, b) => {
        if (a.isOverdue !== b.isOverdue) return a.isOverdue ? -1 : 1;
        if (a.dueDate && b.dueDate) {
          return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
        }
        return b.balanceDue - a.balanceDue;
      });

    res.json(withBalance);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch dues" });
  }
});

export default router;
