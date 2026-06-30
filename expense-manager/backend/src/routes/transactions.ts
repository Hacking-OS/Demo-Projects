import { Router, Response } from "express";
import { TransactionType } from "@prisma/client";
import prisma from "../lib/prisma";
import { authMiddleware, AuthRequest } from "../middleware/auth";

const router = Router();

router.use(authMiddleware);

router.get("/", async (req: AuthRequest, res: Response) => {
  try {
    const type = req.query.type as TransactionType | undefined;
    const limit = Math.min(parseInt(req.query.limit as string) || 50, 200);

    const transactions = await prisma.transaction.findMany({
      where: {
        userId: req.userId,
        ...(type ? { type } : {}),
      },
      include: { category: { select: { id: true, name: true, type: true } } },
      orderBy: { date: "desc" },
      take: limit,
    });

    res.json(transactions);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch transactions" });
  }
});

router.get("/summary", async (req: AuthRequest, res: Response) => {
  try {
    const [credits, debits] = await Promise.all([
      prisma.transaction.aggregate({
        where: { userId: req.userId, type: "CREDIT" },
        _sum: { amount: true },
      }),
      prisma.transaction.aggregate({
        where: { userId: req.userId, type: "DEBIT" },
        _sum: { amount: true },
      }),
    ]);

    const totalCredit = Number(credits._sum.amount ?? 0);
    const totalDebit = Number(debits._sum.amount ?? 0);

    res.json({
      totalCredit,
      totalDebit,
      balance: totalCredit - totalDebit,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch summary" });
  }
});

router.post("/", async (req: AuthRequest, res: Response) => {
  try {
    const { amount, type, categoryId, description, date } = req.body;

    if (!amount || amount <= 0) {
      res.status(400).json({ error: "Amount must be greater than 0" });
      return;
    }

    if (type !== "CREDIT" && type !== "DEBIT") {
      res.status(400).json({ error: "Type must be CREDIT or DEBIT" });
      return;
    }

    if (!categoryId) {
      res.status(400).json({ error: "Category is required" });
      return;
    }

    const category = await prisma.category.findFirst({
      where: {
        id: categoryId,
        OR: [{ userId: req.userId }, { userId: null, isDefault: true }],
        type,
      },
    });

    if (!category) {
      res.status(400).json({ error: "Invalid category for this transaction type" });
      return;
    }

    const transaction = await prisma.transaction.create({
      data: {
        amount,
        type,
        categoryId,
        description: description?.trim() || null,
        date: date ? new Date(date) : new Date(),
        userId: req.userId!,
      },
      include: { category: { select: { id: true, name: true, type: true } } },
    });

    res.status(201).json(transaction);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to create transaction" });
  }
});

router.delete("/:id", async (req: AuthRequest, res: Response) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    if (isNaN(id)) {
      res.status(400).json({ error: "Invalid transaction id" });
      return;
    }

    const transaction = await prisma.transaction.findFirst({
      where: { id, userId: req.userId },
    });

    if (!transaction) {
      res.status(404).json({ error: "Transaction not found" });
      return;
    }

    await prisma.transaction.delete({ where: { id } });
    res.status(204).send();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to delete transaction" });
  }
});

export default router;
