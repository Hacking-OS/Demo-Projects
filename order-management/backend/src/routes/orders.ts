import { Router, Response } from "express";
import prisma from "../lib/prisma";
import { authMiddleware, userMiddleware, AuthRequest } from "../middleware/auth";

const router = Router();

router.use(authMiddleware, userMiddleware);

const orderInclude = {
  items: {
    include: {
      product: { select: { id: true, name: true, stock: true } },
    },
  },
  user: { select: { id: true, name: true, email: true } },
};

router.get("/", async (req: AuthRequest, res: Response) => {
  try {
    const orders = await prisma.order.findMany({
      where: { userId: req.userId },
      include: orderInclude,
      orderBy: { createdAt: "desc" },
    });

    res.json(orders);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch orders" });
  }
});

router.get("/:id", async (req: AuthRequest, res: Response) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    if (isNaN(id)) {
      res.status(400).json({ error: "Invalid order id" });
      return;
    }

    const order = await prisma.order.findFirst({
      where: { id, userId: req.userId },
      include: orderInclude,
    });

    if (!order) {
      res.status(404).json({ error: "Order not found" });
      return;
    }

    res.json(order);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch order" });
  }
});

router.post("/", async (req: AuthRequest, res: Response) => {
  try {
    const { items } = req.body as {
      items: { productId: number; quantity: number }[];
    };

    if (!items?.length) {
      res.status(400).json({ error: "Order must contain at least one item" });
      return;
    }

    const order = await prisma.$transaction(async (tx) => {
      let totalAmount = 0;
      const orderItems: { productId: number; quantity: number; price: number }[] = [];

      for (const item of items) {
        if (!item.productId || !item.quantity || item.quantity < 1) {
          throw new Error("Each item needs a product and quantity of at least 1");
        }

        const product = await tx.product.findUnique({
          where: { id: item.productId },
        });

        if (!product) {
          throw new Error(`Product ${item.productId} not found`);
        }

        if (product.stock < item.quantity) {
          throw new Error(
            `${product.name} is out of stock or insufficient quantity (available: ${product.stock})`
          );
        }

        const price = Number(product.price);
        totalAmount += price * item.quantity;
        orderItems.push({
          productId: product.id,
          quantity: item.quantity,
          price,
        });
      }

      const newOrder = await tx.order.create({
        data: {
          userId: req.userId!,
          totalAmount,
          status: "PENDING",
          items: { create: orderItems },
        },
        include: orderInclude,
      });

      for (const item of orderItems) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { decrement: item.quantity } },
        });
      }

      return newOrder;
    });

    res.status(201).json(order);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to create order";
    res.status(400).json({ error: message });
  }
});

router.delete("/:id", async (req: AuthRequest, res: Response) => {
  try {
    const id = parseInt(String(req.params.id), 10);

    const existing = await prisma.order.findFirst({
      where: { id, userId: req.userId },
      include: { items: true },
    });

    if (!existing) {
      res.status(404).json({ error: "Order not found" });
      return;
    }

    if (existing.status !== "PENDING") {
      res.status(400).json({ error: "Only pending orders can be cancelled" });
      return;
    }

    await prisma.$transaction(async (tx) => {
      for (const item of existing.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { increment: item.quantity } },
        });
      }

      await tx.order.update({
        where: { id },
        data: { status: "CANCELLED" },
      });
    });

    res.status(204).send();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to cancel order" });
  }
});

export default router;
