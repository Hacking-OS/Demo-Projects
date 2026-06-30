import { Router, Response } from "express";
import prisma from "../../lib/prisma";
import { requireAdmin, AuthRequest } from "../../middleware/auth";

const router = Router();
router.use(requireAdmin);

router.get("/stats", async (_req, res: Response) => {
  try {
    const [orders, products, users, revenue] = await Promise.all([
      prisma.order.count(),
      prisma.product.count({ where: { isAvailable: true } }),
      prisma.user.count(),
      prisma.order.aggregate({
        _sum: { totalAmount: true },
        where: { status: { not: "CANCELLED" } },
      }),
    ]);

    const pending = await prisma.order.count({ where: { status: "PENDING" } });

    res.json({
      totalOrders: orders,
      pendingOrders: pending,
      activeProducts: products,
      totalUsers: users,
      totalRevenue: Number(revenue._sum.totalAmount ?? 0),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch stats" });
  }
});

router.get("/users", async (_req, res: Response) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        createdAt: true,
        _count: { select: { orders: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    res.json(
      users.map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        phone: u.phone,
        role: u.role,
        createdAt: u.createdAt,
        orderCount: u._count.orders,
      }))
    );
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch users" });
  }
});

export default router;
