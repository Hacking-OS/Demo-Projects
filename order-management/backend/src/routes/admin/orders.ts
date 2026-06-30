import { Router, Response } from "express";
import { OrderStatus } from "@prisma/client";
import prisma from "../../lib/prisma";
import { authMiddleware, adminMiddleware, AuthRequest } from "../../middleware/auth";

const router = Router();

router.use(authMiddleware, adminMiddleware);

const orderInclude = {
  items: {
    include: {
      product: { select: { id: true, name: true, stock: true } },
    },
  },
  user: { select: { id: true, name: true, email: true } },
};

router.get("/", async (_req: AuthRequest, res: Response) => {
  try {
    const orders = await prisma.order.findMany({
      include: orderInclude,
      orderBy: { createdAt: "desc" },
    });
    res.json(orders);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch orders" });
  }
});

router.patch("/:id/status", async (req: AuthRequest, res: Response) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    const { status } = req.body as { status: OrderStatus };

    const validStatuses: OrderStatus[] = [
      "PENDING",
      "CONFIRMED",
      "SHIPPED",
      "DELIVERED",
      "CANCELLED",
    ];

    if (!validStatuses.includes(status)) {
      res.status(400).json({ error: "Invalid order status" });
      return;
    }

    const existing = await prisma.order.findUnique({
      where: { id },
      include: { items: true },
    });

    if (!existing) {
      res.status(404).json({ error: "Order not found" });
      return;
    }

    const order = await prisma.$transaction(async (tx) => {
      if (status === "CANCELLED" && existing.status !== "CANCELLED") {
        for (const item of existing.items) {
          await tx.product.update({
            where: { id: item.productId },
            data: { stock: { increment: item.quantity } },
          });
        }
      }

      return tx.order.update({
        where: { id },
        data: { status },
        include: orderInclude,
      });
    });

    res.json(order);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to update order status" });
  }
});

router.delete("/:id", async (req: AuthRequest, res: Response) => {
  try {
    const id = parseInt(String(req.params.id), 10);

    const existing = await prisma.order.findUnique({
      where: { id },
      include: { items: true },
    });

    if (!existing) {
      res.status(404).json({ error: "Order not found" });
      return;
    }

    if (existing.status !== "PENDING" && existing.status !== "CANCELLED") {
      res.status(400).json({ error: "Only pending or cancelled orders can be deleted" });
      return;
    }

    await prisma.$transaction(async (tx) => {
      if (existing.status === "PENDING") {
        for (const item of existing.items) {
          await tx.product.update({
            where: { id: item.productId },
            data: { stock: { increment: item.quantity } },
          });
        }
      }
      await tx.order.delete({ where: { id } });
    });

    res.status(204).send();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to delete order" });
  }
});

export default router;
