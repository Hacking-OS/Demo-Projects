import { Router, Response } from "express";
import prisma from "../../lib/prisma";
import { requireAdmin, AuthRequest } from "../../middleware/auth";

const router = Router();
router.use(requireAdmin);

router.get("/", async (req: AuthRequest, res: Response) => {
  try {
    const categoryId = req.query.categoryId
      ? parseInt(String(req.query.categoryId), 10)
      : undefined;

    const products = await prisma.product.findMany({
      where: categoryId ? { categoryId } : undefined,
      include: { category: { select: { id: true, name: true } } },
      orderBy: { name: "asc" },
    });
    res.json(products);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch products" });
  }
});

router.post("/", async (req: AuthRequest, res: Response) => {
  try {
    const { name, description, price, imageUrl, categoryId, isAvailable, isFeatured } =
      req.body;

    if (!name?.trim() || price == null || !categoryId || !imageUrl?.trim()) {
      res.status(400).json({ error: "Name, price, category, and image URL required" });
      return;
    }

    const product = await prisma.product.create({
      data: {
        name: name.trim(),
        description: description?.trim() || null,
        price,
        imageUrl: imageUrl.trim(),
        categoryId,
        isAvailable: isAvailable ?? true,
        isFeatured: isFeatured ?? false,
      },
      include: { category: { select: { id: true, name: true } } },
    });
    res.status(201).json(product);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to create product" });
  }
});

router.put("/:id", async (req: AuthRequest, res: Response) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    const { name, description, price, imageUrl, categoryId, isAvailable, isFeatured } =
      req.body;

    const product = await prisma.product.update({
      where: { id },
      data: {
        ...(name?.trim() ? { name: name.trim() } : {}),
        ...(description !== undefined ? { description: description?.trim() || null } : {}),
        ...(price != null ? { price } : {}),
        ...(imageUrl?.trim() ? { imageUrl: imageUrl.trim() } : {}),
        ...(categoryId ? { categoryId } : {}),
        ...(isAvailable != null ? { isAvailable } : {}),
        ...(isFeatured != null ? { isFeatured } : {}),
      },
      include: { category: { select: { id: true, name: true } } },
    });
    res.json(product);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to update product" });
  }
});

router.delete("/:id", async (req: AuthRequest, res: Response) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    const inOrders = await prisma.orderItem.count({ where: { productId: id } });
    if (inOrders > 0) {
      res.status(400).json({ error: "Product used in orders" });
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
