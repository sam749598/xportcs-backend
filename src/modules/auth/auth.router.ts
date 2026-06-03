// src/modules/auth/auth.router.ts
// POST /api/auth/login — returns JWT for admin dashboard

import { Router, Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { prisma } from "../../lib/prisma.js";
import { requireAuth } from "../../middleware/auth.js";
import { ok, fail, AuthRequest } from "../../types/index.js";

const router = Router();

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

// ── POST /api/auth/login ─────────────────────────────────
router.post("/login", async (req: Request, res: Response) => {
  try {
    const { email, password } = loginSchema.parse(req.body);

    const admin = await prisma.admin.findUnique({ where: { email } });

    if (!admin) {
      res.status(401).json(fail("Invalid credentials"));
      return;
    }

    const valid = await bcrypt.compare(password, admin.passwordHash);
    if (!valid) {
      res.status(401).json(fail("Invalid credentials"));
      return;
    }

    const token = jwt.sign(
      { adminId: admin.id },
      process.env.JWT_SECRET!,
      { expiresIn: process.env.JWT_EXPIRES_IN || "7d" } as jwt.SignOptions
    );

    res.json(
      ok({ token, email: admin.email }, "Login successful")
    );
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json(fail("Validation failed"));
      return;
    }
    console.error(err);
    res.status(500).json(fail("Server error"));
  }
});

// ── GET /api/auth/me — verify token & return admin info ──
router.get("/me", requireAuth, async (req: AuthRequest, res: Response) => {
  const admin = await prisma.admin.findUnique({
    where: { id: req.adminId },
    select: { id: true, email: true, createdAt: true },
  });
  res.json(ok(admin));
});

export default router;
