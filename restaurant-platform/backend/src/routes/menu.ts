import { Router, Response } from "express";
import prisma from "../lib/prisma";

const router = Router();

router.get("/", async (_req, res: Response) => {
  try {
    const categories = await prisma.category.findMany({
      orderBy: { sortOrder: "asc" },
      include: {
        products: {
          where: { isAvailable: true },
          orderBy: { name: "asc" },
        },
      },
    });
    res.json(categories);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch menu" });
  }
});

router.get("/featured", async (_req, res: Response) => {
  try {
    const products = await prisma.product.findMany({
      where: { isAvailable: true, isFeatured: true },
      include: { category: { select: { id: true, name: true } } },
      take: 8,
    });
    res.json(products);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch featured items" });
  }
});

router.get("/products", async (req, res: Response) => {
  try {
    const categoryId = req.query.categoryId
      ? parseInt(String(req.query.categoryId), 10)
      : undefined;
    const search = req.query.search ? String(req.query.search).trim() : undefined;

    const products = await prisma.product.findMany({
      where: {
        isAvailable: true,
        ...(categoryId ? { categoryId } : {}),
        ...(search
          ? {
              OR: [
                { name: { contains: search } },
                { description: { contains: search } },
              ],
            }
          : {}),
      },
      include: { category: { select: { id: true, name: true } } },
      orderBy: { name: "asc" },
    });
    res.json(products);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch products" });
  }
});

export default router;
