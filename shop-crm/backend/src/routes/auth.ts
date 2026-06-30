import { Router, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import prisma from "../lib/prisma";
import { authMiddleware, AuthRequest } from "../middleware/auth";

const router = Router();

const userSelect = {
  id: true,
  name: true,
  email: true,
  shopName: true,
  createdAt: true,
} as const;

function signToken(userId: number) {
  return jwt.sign({ userId }, process.env.JWT_SECRET!, { expiresIn: "7d" });
}

router.post("/register", async (req, res: Response) => {
  try {
    const { name, email, password, shopName } = req.body;
    if (!name?.trim() || !email?.trim() || !password) {
      res.status(400).json({ error: "Name, email, and password are required" });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: "Password must be at least 6 characters" });
      return;
    }

    const count = await prisma.user.count();
    if (count > 0) {
      res.status(403).json({ error: "Shop account already exists. Please log in." });
      return;
    }

    const user = await prisma.user.create({
      data: {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password: await bcrypt.hash(password, 10),
        shopName: shopName?.trim() || null,
      },
      select: userSelect,
    });

    res.status(201).json({ user, token: signToken(user.id) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Registration failed" });
  }
});

router.post("/login", async (req, res: Response) => {
  try {
    const { email, password } = req.body;
    const user = await prisma.user.findUnique({
      where: { email: email?.trim().toLowerCase() },
    });
    if (!user || !(await bcrypt.compare(password, user.password))) {
      res.status(401).json({ error: "Invalid email or password" });
      return;
    }
    const safe = {
      id: user.id,
      name: user.name,
      email: user.email,
      shopName: user.shopName,
      createdAt: user.createdAt,
    };
    res.json({ user: safe, token: signToken(user.id) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Login failed" });
  }
});

router.get("/me", authMiddleware, async (req: AuthRequest, res: Response) => {
  const user = await prisma.user.findUnique({
    where: { id: req.userId },
    select: userSelect,
  });
  res.json(user);
});

export default router;
