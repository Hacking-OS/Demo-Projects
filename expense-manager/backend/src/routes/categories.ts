import { Router, Response } from "express";
import { TransactionType } from "@prisma/client";
import prisma from "../lib/prisma";
import { authMiddleware, AuthRequest } from "../middleware/auth";

const router = Router();

router.use(authMiddleware);

router.get("/", async (req: AuthRequest, res: Response) => {
  try {
    const type = req.query.type as TransactionType | undefined;

    const categories = await prisma.category.findMany({
      where: {
        OR: [{ userId: null, isDefault: true }, { userId: req.userId }],
        ...(type ? { type } : {}),
      },
      orderBy: [{ isDefault: "desc" }, { name: "asc" }],
    });

    res.json(categories);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch categories" });
  }
});

router.post("/", async (req: AuthRequest, res: Response) => {
  try {
    const { name, type } = req.body;

    if (!name?.trim() || !type) {
      res.status(400).json({ error: "Name and type (CREDIT or DEBIT) are required" });
      return;
    }

    if (type !== "CREDIT" && type !== "DEBIT") {
      res.status(400).json({ error: "Type must be CREDIT or DEBIT" });
      return;
    }

    const existing = await prisma.category.findFirst({
      where: {
        name: name.trim(),
        type,
        OR: [{ userId: req.userId }, { userId: null, isDefault: true }],
      },
    });

    if (existing) {
      res.status(409).json({ error: "Category already exists" });
      return;
    }

    const category = await prisma.category.create({
      data: {
        name: name.trim(),
        type,
        userId: req.userId,
        isDefault: false,
      },
    });

    res.status(201).json(category);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to create category" });
  }
});

router.delete("/:id", async (req: AuthRequest, res: Response) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    if (isNaN(id)) {
      res.status(400).json({ error: "Invalid category id" });
      return;
    }

    const category = await prisma.category.findFirst({
      where: { id, userId: req.userId, isDefault: false },
    });

    if (!category) {
      res.status(404).json({ error: "Category not found or cannot be deleted" });
      return;
    }

    const inUse = await prisma.transaction.count({ where: { categoryId: id } });
    if (inUse > 0) {
      res.status(400).json({ error: "Category has transactions and cannot be deleted" });
      return;
    }

    await prisma.category.delete({ where: { id } });
    res.status(204).send();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to delete category" });
  }
});

export default router;
