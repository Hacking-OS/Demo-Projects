import { Router, Response } from "express";
import prisma from "../../lib/prisma";
import { requireAdmin, AuthRequest } from "../../middleware/auth";

const router = Router();
router.use(requireAdmin);

router.get("/", async (_req, res: Response) => {
  try {
    const categories = await prisma.category.findMany({
      orderBy: { sortOrder: "asc" },
      include: {
        products: { orderBy: { name: "asc" } },
        _count: { select: { products: true } },
      },
    });
    res.json(categories);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch categories" });
  }
});

router.post("/", async (req: AuthRequest, res: Response) => {
  try {
    const { name, sortOrder } = req.body;
    if (!name?.trim()) {
      res.status(400).json({ error: "Name is required" });
      return;
    }
    const category = await prisma.category.create({
      data: { name: name.trim(), sortOrder: sortOrder ?? 0 },
    });
    res.status(201).json(category);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to create category" });
  }
});

router.put("/:id", async (req: AuthRequest, res: Response) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    const { name, sortOrder } = req.body;
    const category = await prisma.category.update({
      where: { id },
      data: {
        ...(name?.trim() ? { name: name.trim() } : {}),
        ...(sortOrder != null ? { sortOrder } : {}),
      },
    });
    res.json(category);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to update category" });
  }
});

router.delete("/:id", async (req: AuthRequest, res: Response) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    const count = await prisma.product.count({ where: { categoryId: id } });
    if (count > 0) {
      res.status(400).json({ error: "Category has products" });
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
