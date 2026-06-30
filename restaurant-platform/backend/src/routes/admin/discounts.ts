import { Router, Response } from "express";
import prisma from "../../lib/prisma";
import { requireAdmin, AuthRequest } from "../../middleware/auth";

const router = Router();
router.use(requireAdmin);

router.get("/", async (_req, res: Response) => {
  try {
    const discounts = await prisma.discount.findMany({
      orderBy: { createdAt: "desc" },
      include: { _count: { select: { orders: true } } },
    });
    res.json(
      discounts.map((d) => ({
        ...d,
        usageCount: d._count.orders,
      }))
    );
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch discounts" });
  }
});

router.post("/", async (req: AuthRequest, res: Response) => {
  try {
    const { code, description, type, value, minOrder, isActive, startsAt, expiresAt } =
      req.body;

    if (!code?.trim() || !type || value == null) {
      res.status(400).json({ error: "Code, type, and value required" });
      return;
    }

    const discount = await prisma.discount.create({
      data: {
        code: code.trim().toUpperCase(),
        description: description?.trim() || null,
        type,
        value,
        minOrder: minOrder ?? 0,
        isActive: isActive ?? true,
        startsAt: startsAt ? new Date(startsAt) : null,
        expiresAt: expiresAt ? new Date(expiresAt) : null,
      },
    });
    res.status(201).json(discount);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to create discount" });
  }
});

router.put("/:id", async (req: AuthRequest, res: Response) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    const { code, description, type, value, minOrder, isActive, startsAt, expiresAt } =
      req.body;

    const discount = await prisma.discount.update({
      where: { id },
      data: {
        ...(code?.trim() ? { code: code.trim().toUpperCase() } : {}),
        ...(description !== undefined ? { description: description?.trim() || null } : {}),
        ...(type ? { type } : {}),
        ...(value != null ? { value } : {}),
        ...(minOrder != null ? { minOrder } : {}),
        ...(isActive != null ? { isActive } : {}),
        ...(startsAt !== undefined ? { startsAt: startsAt ? new Date(startsAt) : null } : {}),
        ...(expiresAt !== undefined ? { expiresAt: expiresAt ? new Date(expiresAt) : null } : {}),
      },
    });
    res.json(discount);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to update discount" });
  }
});

router.delete("/:id", async (req: AuthRequest, res: Response) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    await prisma.discount.delete({ where: { id } });
    res.status(204).send();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to delete discount" });
  }
});

export default router;
