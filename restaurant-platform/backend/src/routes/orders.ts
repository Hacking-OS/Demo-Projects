import { Router, Response } from "express";
import prisma from "../lib/prisma";
import { optionalAuth, requireAuth, AuthRequest } from "../middleware/auth";
import { calcDiscountAmount, isDiscountValid } from "../lib/discounts";

const router = Router();

const orderInclude = {
  items: {
    include: {
      product: { select: { id: true, name: true, imageUrl: true } },
    },
  },
  discount: { select: { id: true, code: true, type: true, value: true } },
};

router.post("/", optionalAuth, async (req: AuthRequest, res: Response) => {
  try {
    const {
      items,
      guestName,
      guestEmail,
      guestPhone,
      discountCode,
      notes,
    } = req.body as {
      items: { productId: number; quantity: number }[];
      guestName?: string;
      guestEmail?: string;
      guestPhone?: string;
      discountCode?: string;
      notes?: string;
    };

    if (!items?.length) {
      res.status(400).json({ error: "Order must contain at least one item" });
      return;
    }

    if (!req.userId && (!guestName?.trim() || !guestPhone?.trim())) {
      res.status(400).json({ error: "Name and phone are required for guest orders" });
      return;
    }

    const order = await prisma.$transaction(async (tx) => {
      let subtotal = 0;
      const orderItems: { productId: number; quantity: number; price: number }[] = [];

      for (const item of items) {
        const product = await tx.product.findFirst({
          where: { id: item.productId, isAvailable: true },
        });
        if (!product) throw new Error(`Item ${item.productId} unavailable`);
        if (!item.quantity || item.quantity < 1) throw new Error("Invalid quantity");

        const price = Number(product.price);
        subtotal += price * item.quantity;
        orderItems.push({ productId: product.id, quantity: item.quantity, price });
      }

      let discountAmount = 0;
      let discountId: number | null = null;
      let appliedCode: string | null = null;

      if (discountCode?.trim()) {
        const discount = await tx.discount.findUnique({
          where: { code: discountCode.trim().toUpperCase() },
        });
        if (!discount) throw new Error("Invalid discount code");
        const errMsg = isDiscountValid(discount, subtotal);
        if (errMsg) throw new Error(errMsg);
        discountAmount = calcDiscountAmount(subtotal, discount);
        discountId = discount.id;
        appliedCode = discount.code;
      }

      const user = req.userId
        ? await tx.user.findUnique({ where: { id: req.userId } })
        : null;

      return tx.order.create({
        data: {
          userId: req.userId ?? null,
          guestName: user?.name ?? guestName?.trim() ?? null,
          guestEmail: user?.email ?? guestEmail?.trim() ?? null,
          guestPhone: user?.phone ?? guestPhone?.trim() ?? null,
          subtotal,
          discountAmount,
          totalAmount: subtotal - discountAmount,
          discountId,
          discountCode: appliedCode,
          notes: notes?.trim() || null,
          status: "PENDING",
          items: { create: orderItems },
        },
        include: orderInclude,
      });
    });

    res.status(201).json(order);
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : "Order failed",
    });
  }
});

router.get("/track/:id", async (req, res: Response) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    const phone = req.query.phone ? String(req.query.phone) : undefined;

    const order = await prisma.order.findUnique({
      where: { id },
      include: orderInclude,
    });

    if (!order) {
      res.status(404).json({ error: "Order not found" });
      return;
    }

    if (phone && order.guestPhone !== phone) {
      res.status(403).json({ error: "Phone number does not match" });
      return;
    }

    res.json(order);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to track order" });
  }
});

router.get("/my", requireAuth, async (req: AuthRequest, res: Response) => {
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

export default router;
