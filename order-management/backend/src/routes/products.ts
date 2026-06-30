import { Router, Response } from "express";
import prisma from "../lib/prisma";
import { withStockStatus } from "../lib/products";
import {
  buildProductWhere,
  parseProductFilters,
  productInclude,
} from "../lib/productFilters";
import { mapProductList } from "../lib/productMapper";
import { authMiddleware, AuthRequest } from "../middleware/auth";

const router = Router();

router.use(authMiddleware);

router.get("/", async (req: AuthRequest, res: Response) => {
  try {
    const filters = parseProductFilters(req.query as Record<string, unknown>);
    const where = buildProductWhere(filters);

    const products = await prisma.product.findMany({
      where,
      orderBy: { name: "asc" },
      include: productInclude,
    });

    res.json(mapProductList(products));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch products" });
  }
});

router.get("/:id", async (req: AuthRequest, res: Response) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    if (isNaN(id)) {
      res.status(400).json({ error: "Invalid product id" });
      return;
    }

    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        category: { select: { id: true, name: true } },
        subCategory: { select: { id: true, name: true } },
        reviews: {
          include: { user: { select: { id: true, name: true } } },
          orderBy: { createdAt: "desc" },
        },
      },
    });

    if (!product) {
      res.status(404).json({ error: "Product not found" });
      return;
    }

    const avgRating =
      product.reviews.length > 0
        ? product.reviews.reduce((sum, r) => sum + r.rating, 0) / product.reviews.length
        : null;

    res.json({
      ...withStockStatus(product),
      averageRating: avgRating ? Math.round(avgRating * 10) / 10 : null,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch product" });
  }
});

export default router;
