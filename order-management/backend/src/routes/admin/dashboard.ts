import { Router, Response } from "express";
import prisma from "../../lib/prisma";
import { authMiddleware, adminMiddleware, AuthRequest } from "../../middleware/auth";

const router = Router();

router.use(authMiddleware, adminMiddleware);

router.get("/stats", async (_req: AuthRequest, res: Response) => {
  try {
    const [
      totalUsers,
      totalProducts,
      totalOrders,
      pendingOrders,
      outOfStock,
      lowStock,
    ] = await Promise.all([
      prisma.user.count({ where: { role: "USER" } }),
      prisma.product.count(),
      prisma.order.count(),
      prisma.order.count({ where: { status: "PENDING" } }),
      prisma.product.count({ where: { stock: 0 } }),
      prisma.product.count({ where: { stock: { gt: 0, lte: 5 } } }),
    ]);

    res.json({
      totalUsers,
      totalProducts,
      totalOrders,
      pendingOrders,
      outOfStock,
      lowStock,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch stats" });
  }
});

router.get("/users", async (_req: AuthRequest, res: Response) => {
  try {
    const users = await prisma.user.findMany({
      where: { role: "USER" },
      select: {
        id: true,
        name: true,
        email: true,
        createdAt: true,
        _count: { select: { orders: true, reviews: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    res.json(
      users.map(({ _count, ...user }) => ({
        ...user,
        orderCount: _count.orders,
        reviewCount: _count.reviews,
      }))
    );
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch users" });
  }
});

export default router;
