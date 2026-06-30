import { Router, Response } from "express";
import prisma from "../lib/prisma";
import { authMiddleware, AuthRequest } from "../middleware/auth";

const router = Router();
router.use(authMiddleware);

router.get("/", async (req: AuthRequest, res: Response) => {
  try {
    const customerId = req.query.customerId
      ? parseInt(String(req.query.customerId), 10)
      : undefined;

    if (!customerId) {
      res.status(400).json({ error: "customerId query required" });
      return;
    }

    const notes = await prisma.customerNote.findMany({
      where: { customerId },
      orderBy: { createdAt: "desc" },
    });

    res.json(notes);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch notes" });
  }
});

router.post("/", async (req: AuthRequest, res: Response) => {
  try {
    const { customerId, content } = req.body;
    if (!customerId || !content?.trim()) {
      res.status(400).json({ error: "Customer and note content required" });
      return;
    }

    const customer = await prisma.customer.findUnique({ where: { id: customerId } });
    if (!customer) {
      res.status(404).json({ error: "Customer not found" });
      return;
    }

    const note = await prisma.customerNote.create({
      data: { customerId, content: content.trim() },
    });

    res.status(201).json(note);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to create note" });
  }
});

router.put("/:id", async (req: AuthRequest, res: Response) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    const { content } = req.body;

    if (!content?.trim()) {
      res.status(400).json({ error: "Note content required" });
      return;
    }

    const note = await prisma.customerNote.update({
      where: { id },
      data: { content: content.trim() },
    });

    res.json(note);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to update note" });
  }
});

router.delete("/:id", async (req: AuthRequest, res: Response) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    await prisma.customerNote.delete({ where: { id } });
    res.status(204).send();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to delete note" });
  }
});

export default router;
