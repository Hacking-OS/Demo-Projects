import { Router, Response } from "express";
import prisma from "../lib/prisma";
import { balanceDue, mapPurchase } from "../lib/purchases";
import { authMiddleware, AuthRequest } from "../middleware/auth";

const router = Router();
router.use(authMiddleware);

async function customerSummary(customerId: number) {
  const purchases = await prisma.purchase.findMany({
    where: { customerId, status: { notIn: ["CANCELLED", "WRITTEN_OFF"] } },
    select: { totalAmount: true, paidAmount: true },
  });
  const totalPurchases = purchases.length;
  const totalSpent = purchases.reduce((s, p) => s + Number(p.totalAmount), 0);
  const totalDue = purchases.reduce(
    (s, p) => s + balanceDue(p.totalAmount, p.paidAmount),
    0
  );
  return { totalPurchases, totalSpent, totalDue };
}

router.get("/", async (req: AuthRequest, res: Response) => {
  try {
    const search = req.query.search ? String(req.query.search).trim() : undefined;
    const hasDue = req.query.hasDue === "true";

    const customers = await prisma.customer.findMany({
      where: {
        ...(search
          ? {
              OR: [
                { name: { contains: search } },
                { phone: { contains: search } },
                { email: { contains: search } },
              ],
            }
          : {}),
      },
      orderBy: { updatedAt: "desc" },
      include: {
        _count: { select: { purchases: true, notes: true } },
      },
    });

    const enriched = await Promise.all(
      customers.map(async (c) => {
        const summary = await customerSummary(c.id);
        return {
          id: c.id,
          name: c.name,
          phone: c.phone,
          email: c.email,
          address: c.address,
          createdAt: c.createdAt,
          updatedAt: c.updatedAt,
          purchaseCount: c._count.purchases,
          noteCount: c._count.notes,
          totalSpent: summary.totalSpent,
          totalDue: summary.totalDue,
        };
      })
    );

    const filtered = hasDue ? enriched.filter((c) => c.totalDue > 0) : enriched;
    res.json(filtered);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch customers" });
  }
});

router.get("/:id", async (req: AuthRequest, res: Response) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    const customer = await prisma.customer.findUnique({
      where: { id },
      include: {
        purchases: {
          include: { payments: { orderBy: { paidAt: "desc" } } },
          orderBy: { purchaseDate: "desc" },
        },
        notes: { orderBy: { createdAt: "desc" } },
      },
    });

    if (!customer) {
      res.status(404).json({ error: "Customer not found" });
      return;
    }

    const summary = await customerSummary(id);

    res.json({
      ...customer,
      purchases: customer.purchases.map(mapPurchase),
      summary,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch customer" });
  }
});

router.post("/", async (req: AuthRequest, res: Response) => {
  try {
    const { name, phone, email, address } = req.body;
    if (!name?.trim() || !phone?.trim()) {
      res.status(400).json({ error: "Name and phone are required" });
      return;
    }

    const customer = await prisma.customer.create({
      data: {
        name: name.trim(),
        phone: phone.trim(),
        email: email?.trim() || null,
        address: address?.trim() || null,
      },
    });

    res.status(201).json(customer);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to create customer" });
  }
});

router.put("/:id", async (req: AuthRequest, res: Response) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    const { name, phone, email, address } = req.body;

    const customer = await prisma.customer.update({
      where: { id },
      data: {
        ...(name?.trim() ? { name: name.trim() } : {}),
        ...(phone?.trim() ? { phone: phone.trim() } : {}),
        ...(email !== undefined ? { email: email?.trim() || null } : {}),
        ...(address !== undefined ? { address: address?.trim() || null } : {}),
      },
    });

    res.json(customer);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to update customer" });
  }
});

router.delete("/:id", async (req: AuthRequest, res: Response) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    await prisma.customer.delete({ where: { id } });
    res.status(204).send();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to delete customer" });
  }
});

export default router;
