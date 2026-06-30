import { Router, Response } from "express";
import prisma from "../../lib/prisma";
import { withStockStatus } from "../../lib/products";
import {
  buildProductWhere,
  parseProductFilters,
  productInclude,
} from "../../lib/productFilters";
import { mapProductList } from "../../lib/productMapper";
import { authMiddleware, adminMiddleware, AuthRequest } from "../../middleware/auth";

const router = Router();

router.use(authMiddleware, adminMiddleware);

router.get("/", async (req: AuthRequest, res: Response) => {
  try {
    const filters = parseProductFilters(req.query as Record<string, unknown>);
    const where = buildProductWhere(filters);

    const products = await prisma.product.findMany({
      where,
      orderBy: { name: "asc" },
      include: {
        ...productInclude,
        orderItems: { select: { id: true } },
      },
    });

    const result = products.map((p) => {
      const mapped = mapProductList([p])[0];
      return {
        ...mapped,
        orderCount: p.orderItems.length,
      };
    });

    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch products" });
  }
});

router.post("/", async (req: AuthRequest, res: Response) => {
  try {
    const {
      name,
      description,
      price,
      stock,
      imageUrl,
      categoryId,
      subCategoryId,
    } = req.body;

    if (!name?.trim() || price == null || price < 0) {
      res.status(400).json({ error: "Name and valid price are required" });
      return;
    }

    if (!imageUrl?.trim()) {
      res.status(400).json({ error: "Image URL is required" });
      return;
    }

    if (!categoryId || !subCategoryId) {
      res.status(400).json({ error: "Category and subcategory are required" });
      return;
    }

    const subCategory = await prisma.subCategory.findFirst({
      where: { id: subCategoryId, categoryId },
    });

    if (!subCategory) {
      res.status(400).json({ error: "Invalid category or subcategory" });
      return;
    }

    const product = await prisma.product.create({
      data: {
        name: name.trim(),
        description: description?.trim() || null,
        price,
        stock: stock ?? 0,
        imageUrl: imageUrl.trim(),
        categoryId,
        subCategoryId,
      },
      include: {
        category: { select: { id: true, name: true } },
        subCategory: { select: { id: true, name: true } },
      },
    });

    res.status(201).json(withStockStatus(product));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to create product" });
  }
});

router.put("/:id", async (req: AuthRequest, res: Response) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    if (isNaN(id)) {
      res.status(400).json({ error: "Invalid product id" });
      return;
    }

    const {
      name,
      description,
      price,
      stock,
      imageUrl,
      categoryId,
      subCategoryId,
    } = req.body;

    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) {
      res.status(404).json({ error: "Product not found" });
      return;
    }

    if (categoryId && subCategoryId) {
      const subCategory = await prisma.subCategory.findFirst({
        where: { id: subCategoryId, categoryId },
      });
      if (!subCategory) {
        res.status(400).json({ error: "Invalid category or subcategory" });
        return;
      }
    }

    const product = await prisma.product.update({
      where: { id },
      data: {
        ...(name?.trim() ? { name: name.trim() } : {}),
        ...(description !== undefined ? { description: description?.trim() || null } : {}),
        ...(price != null ? { price } : {}),
        ...(stock != null ? { stock } : {}),
        ...(imageUrl?.trim() ? { imageUrl: imageUrl.trim() } : {}),
        ...(categoryId ? { categoryId } : {}),
        ...(subCategoryId ? { subCategoryId } : {}),
      },
      include: {
        category: { select: { id: true, name: true } },
        subCategory: { select: { id: true, name: true } },
      },
    });

    res.json(withStockStatus(product));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to update product" });
  }
});

router.delete("/:id", async (req: AuthRequest, res: Response) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    if (isNaN(id)) {
      res.status(400).json({ error: "Invalid product id" });
      return;
    }

    const inOrders = await prisma.orderItem.count({ where: { productId: id } });
    if (inOrders > 0) {
      res.status(400).json({ error: "Product is used in orders and cannot be deleted" });
      return;
    }

    await prisma.product.delete({ where: { id } });
    res.status(204).send();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to delete product" });
  }
});

export default router;
