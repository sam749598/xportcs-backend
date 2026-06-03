// src/modules/blog/blog.router.ts
// Public: GET posts/slugs | Admin: full CRUD

import { Router, Request, Response } from "express";
import { z } from "zod";
import { prisma } from "../../lib/prisma.js";
import { requireAuth } from "../../middleware/auth.js";
import { ok, fail, paginate } from "../../types/index.js";

const router = Router();

// ── Zod schemas ──────────────────────────────────────────
const createPostSchema = z.object({
  title: z.string().min(3).max(200),
  slug: z
    .string()
    .min(3)
    .max(200)
    .regex(/^[a-z0-9-]+$/, "Slug: lowercase letters, numbers, hyphens only"),
  excerpt: z.string().max(500).optional(),
  body: z.string().min(10),
  coverImage: z.string().url().optional().or(z.literal("")),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).default("DRAFT"),
  tags: z.array(z.string()).default([]),
  publishedAt: z.string().datetime().optional(),
});

const updatePostSchema = createPostSchema.partial();

// ────────────────────────────────────────────────────────
// PUBLIC ROUTES
// ────────────────────────────────────────────────────────

// GET /api/blog — list published posts (paginated)
router.get("/", async (req: Request, res: Response) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(20, Number(req.query.limit) || 6);
  const skip = (page - 1) * limit;
  const tag = req.query.tag as string | undefined;

  const where = {
    status: "PUBLISHED" as const,
    ...(tag ? { tags: { has: tag } } : {}),
  };

  const [posts, total] = await Promise.all([
    prisma.blogPost.findMany({
      where,
      orderBy: { publishedAt: "desc" },
      skip,
      take: limit,
      select: {
        id: true,
        title: true,
        slug: true,
        excerpt: true,
        coverImage: true,
        tags: true,
        publishedAt: true,
      },
    }),
    prisma.blogPost.count({ where }),
  ]);

  res.json(ok(paginate(posts, total, page, limit)));
});

// GET /api/blog/:slug — single published post
router.get("/:slug", async (req: Request, res: Response) => {
  const post = await prisma.blogPost.findFirst({
    where: { slug: req.params.slug, status: "PUBLISHED" },
  });

  if (!post) {
    res.status(404).json(fail("Not found", "Post not found"));
    return;
  }

  res.json(ok(post));
});

// ────────────────────────────────────────────────────────
// ADMIN ROUTES (JWT protected)
// ────────────────────────────────────────────────────────

// GET /api/blog/admin/all — all posts regardless of status
router.get("/admin/all", requireAuth, async (req: Request, res: Response) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Number(req.query.limit) || 20);
  const skip = (page - 1) * limit;
  const status = req.query.status as string | undefined;

  const where = status ? { status: status as "DRAFT" | "PUBLISHED" | "ARCHIVED" } : {};

  const [posts, total] = await Promise.all([
    prisma.blogPost.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
    }),
    prisma.blogPost.count({ where }),
  ]);

  res.json(ok(paginate(posts, total, page, limit)));
});

// POST /api/blog — create post
router.post("/", requireAuth, async (req: Request, res: Response) => {
  const data = createPostSchema.parse(req.body);

  const post = await prisma.blogPost.create({
    data: {
      ...data,
      publishedAt:
        data.status === "PUBLISHED"
          ? data.publishedAt
            ? new Date(data.publishedAt)
            : new Date()
          : null,
    },
  });

  res.status(201).json(ok(post, "Post created successfully"));
});

// PATCH /api/blog/:id — update post
router.patch("/:id", requireAuth, async (req: Request, res: Response) => {
  const data = updatePostSchema.parse(req.body);

  const existing = await prisma.blogPost.findUnique({
    where: { id: req.params.id },
  });

  if (!existing) {
    res.status(404).json(fail("Not found"));
    return;
  }

  const post = await prisma.blogPost.update({
    where: { id: req.params.id },
    data: {
      ...data,
      // Auto-set publishedAt when publishing for the first time
      ...(data.status === "PUBLISHED" && !existing.publishedAt
        ? { publishedAt: new Date() }
        : {}),
    },
  });

  res.json(ok(post, "Post updated"));
});

// DELETE /api/blog/:id
router.delete("/:id", requireAuth, async (req: Request, res: Response) => {
  await prisma.blogPost.delete({ where: { id: req.params.id } });
  res.json(ok(null, "Post deleted"));
});

export default router;
