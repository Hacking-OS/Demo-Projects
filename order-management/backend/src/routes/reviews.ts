import { Router, Response } from "express";
import prisma from "../lib/prisma";
import { authMiddleware, userMiddleware, AuthRequest } from "../middleware/auth";

const router = Router();

router.get("/product/:productId", authMiddleware, userMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const productId = parseInt(String(req.params.productId), 10);
    if (isNaN(productId)) {
      res.status(400).json({ error: "Invalid product id" });
      return;
    }

    const reviews = await prisma.review.findMany({
      where: { productId },
      include: { user: { select: { id: true, name: true } } },
      orderBy: { createdAt: "desc" },
    });

    res.json(reviews);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch reviews" });
  }
});

router.post("/", authMiddleware, userMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { productId, rating, comment } = req.body;

    if (!productId || !rating || rating < 1 || rating > 5) {
      res.status(400).json({ error: "Product id and rating (1-5) are required" });
      return;
    }

    const product = await prisma.product.findUnique({ where: { id: productId } });
    if (!product) {
      res.status(404).json({ error: "Product not found" });
      return;
    }

    const review = await prisma.review.upsert({
      where: {
        userId_productId: { userId: req.userId!, productId },
      },
      update: {
        rating,
        comment: comment?.trim() || null,
      },
      create: {
        userId: req.userId!,
        productId,
        rating,
        comment: comment?.trim() || null,
      },
      include: { user: { select: { id: true, name: true } } },
    });

    res.status(201).json(review);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to save review" });
  }
});

router.delete("/:id", authMiddleware, userMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const id = parseInt(String(req.params.id), 10);

    const review = await prisma.review.findFirst({
      where: { id, userId: req.userId },
    });

    if (!review) {
      res.status(404).json({ error: "Review not found" });
      return;
    }

    await prisma.review.delete({ where: { id } });
    res.status(204).send();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to delete review" });
  }
});

export default router;
