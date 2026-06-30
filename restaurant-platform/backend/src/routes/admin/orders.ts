import { Router, Response } from "express";
import { OrderStatus } from "@prisma/client";
import prisma from "../../lib/prisma";
import { requireAdmin, AuthRequest } from "../../middleware/auth";

const router = Router();
router.use(requireAdmin);

const orderInclude = {
  items: {
    include: {
      product: { select: { id: true, name: true } },
    },
  },
  user: { select: { id: true, name: true, email: true } },
  discount: { select: { id: true, code: true } },
};

router.get("/", async (_req, res: Response) => {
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
    const valid: OrderStatus[] = [
      "PENDING",
      "CONFIRMED",
      "PREPARING",
      "READY",
      "DELIVERED",
      "CANCELLED",
    ];
    if (!valid.includes(status)) {
      res.status(400).json({ error: "Invalid status" });
      return;
    }
    const order = await prisma.order.update({
      where: { id },
      data: { status },
      include: orderInclude,
    });
    res.json(order);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to update order" });
  }
});

export default router;
