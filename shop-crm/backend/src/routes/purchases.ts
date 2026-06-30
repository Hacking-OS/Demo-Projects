import { Router, Response } from "express";
import { PurchaseStatus } from "@prisma/client";
import prisma from "../lib/prisma";
import { balanceDue, mapPurchase, computePurchaseStatus, shouldAutoSyncStatus } from "../lib/purchases";
import { authMiddleware, AuthRequest } from "../middleware/auth";

const router = Router();
router.use(authMiddleware);

router.get("/", async (req: AuthRequest, res: Response) => {
  try {
    const customerId = req.query.customerId
      ? parseInt(String(req.query.customerId), 10)
      : undefined;

    const purchases = await prisma.purchase.findMany({
      where: customerId ? { customerId } : undefined,
      include: {
        customer: { select: { id: true, name: true, phone: true } },
        payments: { orderBy: { paidAt: "desc" } },
      },
      orderBy: { purchaseDate: "desc" },
    });

    res.json(purchases.map(mapPurchase));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch purchases" });
  }
});

router.get("/:id", async (req: AuthRequest, res: Response) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    const purchase = await prisma.purchase.findUnique({
      where: { id },
      include: {
        customer: { select: { id: true, name: true, phone: true } },
        payments: { orderBy: { paidAt: "desc" } },
      },
    });

    if (!purchase) {
      res.status(404).json({ error: "Purchase not found" });
      return;
    }

    res.json(mapPurchase(purchase));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch purchase" });
  }
});

router.post("/", async (req: AuthRequest, res: Response) => {
  try {
    const { customerId, description, totalAmount, paidAmount, purchaseDate, dueDate } =
      req.body;

    if (!customerId || !description?.trim() || totalAmount == null) {
      res.status(400).json({ error: "Customer, description, and total amount required" });
      return;
    }

    const total = Number(totalAmount);
    const paid = Number(paidAmount ?? 0);

    if (total < 0 || paid < 0 || paid > total) {
      res.status(400).json({ error: "Invalid amounts" });
      return;
    }

    const customer = await prisma.customer.findUnique({ where: { id: customerId } });
    if (!customer) {
      res.status(404).json({ error: "Customer not found" });
      return;
    }

    const purchase = await prisma.$transaction(async (tx) => {
      const status = computePurchaseStatus(total, paid, dueDate ? new Date(dueDate) : null);

      const created = await tx.purchase.create({
        data: {
          customerId,
          description: description.trim(),
          totalAmount: total,
          paidAmount: paid,
          purchaseDate: purchaseDate ? new Date(purchaseDate) : new Date(),
          dueDate: dueDate ? new Date(dueDate) : null,
          status,
        },
      });

      if (paid > 0) {
        await tx.payment.create({
          data: {
            purchaseId: created.id,
            amount: paid,
            note: "Initial payment",
          },
        });
      }

      return tx.purchase.findUnique({
        where: { id: created.id },
        include: {
          customer: { select: { id: true, name: true, phone: true } },
          payments: { orderBy: { paidAt: "desc" } },
        },
      });
    });

    res.status(201).json(mapPurchase(purchase!));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to create purchase" });
  }
});

router.patch("/:id/status", async (req: AuthRequest, res: Response) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    const { status } = req.body as { status: PurchaseStatus };

    const valid: PurchaseStatus[] = [
      "PENDING",
      "PARTIAL",
      "PAID",
      "OVERDUE",
      "CANCELLED",
      "WRITTEN_OFF",
    ];
    if (!valid.includes(status)) {
      res.status(400).json({ error: "Invalid status" });
      return;
    }

    const existing = await prisma.purchase.findUnique({ where: { id } });
    if (!existing) {
      res.status(404).json({ error: "Purchase not found" });
      return;
    }

    const purchase = await prisma.purchase.update({
      where: { id },
      data: { status },
      include: {
        customer: { select: { id: true, name: true, phone: true } },
        payments: { orderBy: { paidAt: "desc" } },
      },
    });

    res.json(mapPurchase(purchase));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to update status" });
  }
});

router.put("/:id", async (req: AuthRequest, res: Response) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    const { description, totalAmount, purchaseDate, dueDate } = req.body;

    const existing = await prisma.purchase.findUnique({ where: { id } });
    if (!existing) {
      res.status(404).json({ error: "Purchase not found" });
      return;
    }

    const total = totalAmount != null ? Number(totalAmount) : Number(existing.totalAmount);
    const paid = Number(existing.paidAmount);

    if (total < paid) {
      res.status(400).json({ error: "Total cannot be less than amount already paid" });
      return;
    }

    const purchase = await prisma.purchase.update({
      where: { id },
      data: {
        ...(description?.trim() ? { description: description.trim() } : {}),
        ...(totalAmount != null ? { totalAmount: total } : {}),
        ...(purchaseDate ? { purchaseDate: new Date(purchaseDate) } : {}),
        ...(dueDate !== undefined ? { dueDate: dueDate ? new Date(dueDate) : null } : {}),
        ...(shouldAutoSyncStatus(existing.status)
          ? {
              status: computePurchaseStatus(
                total,
                paid,
                dueDate !== undefined
                  ? dueDate
                    ? new Date(dueDate)
                    : null
                  : existing.dueDate
              ),
            }
          : {}),
      },
      include: {
        customer: { select: { id: true, name: true, phone: true } },
        payments: { orderBy: { paidAt: "desc" } },
      },
    });

    res.json(mapPurchase(purchase));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to update purchase" });
  }
});

router.post("/:id/payments", async (req: AuthRequest, res: Response) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    const { amount, note, paidAt } = req.body;
    const payAmount = Number(amount);

    if (!payAmount || payAmount <= 0) {
      res.status(400).json({ error: "Valid payment amount required" });
      return;
    }

    const purchase = await prisma.purchase.findUnique({ where: { id } });
    if (!purchase) {
      res.status(404).json({ error: "Purchase not found" });
      return;
    }

    const remaining = balanceDue(purchase.totalAmount, purchase.paidAmount);
    if (payAmount > remaining) {
      res.status(400).json({ error: `Payment exceeds balance due ($${remaining.toFixed(2)})` });
      return;
    }

    const updated = await prisma.$transaction(async (tx) => {
      await tx.payment.create({
        data: {
          purchaseId: id,
          amount: payAmount,
          note: note?.trim() || null,
          paidAt: paidAt ? new Date(paidAt) : new Date(),
        },
      });

      const newPaid = Number(purchase.paidAmount) + payAmount;
      const newStatus = shouldAutoSyncStatus(purchase.status)
        ? computePurchaseStatus(
            Number(purchase.totalAmount),
            newPaid,
            purchase.dueDate
          )
        : purchase.status;

      return tx.purchase.update({
        where: { id },
        data: { paidAmount: newPaid, status: newStatus },
        include: {
          customer: { select: { id: true, name: true, phone: true } },
          payments: { orderBy: { paidAt: "desc" } },
        },
      });
    });

    res.json(mapPurchase(updated));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to record payment" });
  }
});

router.delete("/:id", async (req: AuthRequest, res: Response) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    await prisma.purchase.delete({ where: { id } });
    res.status(204).send();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to delete purchase" });
  }
});

export default router;
