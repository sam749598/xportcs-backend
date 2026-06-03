// src/modules/product/product.router.ts
// Public: GET products | Admin: full CRUD

import { Router, Request, Response } from "express";
import { z } from "zod";
import { prisma } from "../../lib/prisma.js";
import { requireAuth } from "../../middleware/auth.js";
import { ok, fail } from "../../types/index.js";

const router = Router();

// ── Zod schemas ──────────────────────────────────────────
const productSchema = z.object({
  title: z.string().min(2).max(200),
  slug: z
    .string()
    .min(2)
    .max(200)
    .regex(/^[a-z0-9-]+$/),
  ctaTitle: z.string().min(2).max(100),
  description: z.string().min(10),
  imageUrl: z.string().url().optional().or(z.literal("")),
  category: z.string().optional(),
  isActive: z.boolean().default(true),
  order: z.number().int().default(0),
});

// ────────────────────────────────────────────────────────
// PUBLIC
// ────────────────────────────────────────────────────────

// GET /api/products
router.get("/", async (_req: Request, res: Response) => {
  const products = await prisma.product.findMany({
    where: { isActive: true },
    orderBy: [{ order: "asc" }, { createdAt: "desc" }],
  });
  res.json(ok(products));
});

// GET /api/products/:slug
router.get("/:slug", async (req: Request, res: Response) => {
  const product = await prisma.product.findFirst({
    where: { slug: req.params.slug, isActive: true },
  });
  if (!product) {
    res.status(404).json(fail("Not found"));
    return;
  }
  res.json(ok(product));
});

// ────────────────────────────────────────────────────────
// ADMIN
// ────────────────────────────────────────────────────────

// GET /api/products/admin/all
router.get("/admin/all", requireAuth, async (_req: Request, res: Response) => {
  const products = await prisma.product.findMany({
    orderBy: [{ order: "asc" }, { createdAt: "desc" }],
  });
  res.json(ok(products));
});

// POST /api/products
router.post("/", requireAuth, async (req: Request, res: Response) => {
  const data = productSchema.parse(req.body);
  const product = await prisma.product.create({ data });
  res.status(201).json(ok(product, "Product created"));
});

// PATCH /api/products/:id
router.patch("/:id", requireAuth, async (req: Request, res: Response) => {
  const data = productSchema.partial().parse(req.body);
  const product = await prisma.product.update({
    where: { id: req.params.id },
    data,
  });
  res.json(ok(product, "Product updated"));
});

// DELETE /api/products/:id
router.delete("/:id", requireAuth, async (req: Request, res: Response) => {
  await prisma.product.delete({ where: { id: req.params.id } });
  res.json(ok(null, "Product deleted"));
});

// PATCH /api/products/reorder — bulk reorder
router.patch("/reorder", requireAuth, async (req: Request, res: Response) => {
  const { ids } = z.object({ ids: z.array(z.string()) }).parse(req.body);

  await Promise.all(
    ids.map((id, index) =>
      prisma.product.update({ where: { id }, data: { order: index } })
    )
  );

  res.json(ok(null, "Products reordered"));
});

export default router;
