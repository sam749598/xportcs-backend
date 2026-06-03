// src/modules/gallery/gallery.router.ts
// Public: GET gallery | Admin: upload images, add YT URLs, delete

import { Router, Request, Response } from "express";
import multer from "multer";
import { z } from "zod";
import { prisma } from "../../lib/prisma.js";
import { uploadImage, deleteImage } from "../../lib/cloudinary.js";
import { requireAuth } from "../../middleware/auth.js";
import { ok, fail } from "../../types/index.js";
import fs from "fs";

const router = Router();

// Multer: temp disk storage before Cloudinary upload
const upload = multer({
  dest: "/tmp/uploads/",
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB max
  fileFilter: (_req, file, cb) => {
    const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Only JPEG, PNG, WebP and GIF images are allowed"));
    }
  },
});

const videoSchema = z.object({
  url: z
    .string()
    .url()
    .refine(
      (url) =>
        url.includes("youtube.com") || url.includes("youtu.be"),
      "Only YouTube URLs are supported"
    ),
  caption: z.string().max(300).optional(),
  order: z.number().int().default(0),
});

// ────────────────────────────────────────────────────────
// PUBLIC
// ────────────────────────────────────────────────────────

// GET /api/gallery — all active items
router.get("/", async (_req: Request, res: Response) => {
  const items = await prisma.galleryItem.findMany({
    where: { isActive: true },
    orderBy: [{ order: "asc" }, { createdAt: "desc" }],
  });
  res.json(ok(items));
});

// GET /api/gallery/images
router.get("/images", async (_req: Request, res: Response) => {
  const items = await prisma.galleryItem.findMany({
    where: { isActive: true, type: "IMAGE" },
    orderBy: [{ order: "asc" }, { createdAt: "desc" }],
  });
  res.json(ok(items));
});

// GET /api/gallery/videos
router.get("/videos", async (_req: Request, res: Response) => {
  const items = await prisma.galleryItem.findMany({
    where: { isActive: true, type: "VIDEO" },
    orderBy: [{ order: "asc" }, { createdAt: "desc" }],
  });
  res.json(ok(items));
});

// ────────────────────────────────────────────────────────
// ADMIN
// ────────────────────────────────────────────────────────

// GET /api/gallery/admin/all
router.get("/admin/all", requireAuth, async (_req: Request, res: Response) => {
  const items = await prisma.galleryItem.findMany({
    orderBy: [{ order: "asc" }, { createdAt: "desc" }],
  });
  res.json(ok(items));
});

// POST /api/gallery/upload — upload image to Cloudinary
router.post(
  "/upload",
  requireAuth,
  upload.single("image"),
  async (req: Request, res: Response) => {
    if (!req.file) {
      res.status(400).json(fail("No image file provided"));
      return;
    }

    try {
      const { url, publicId } = await uploadImage(
        req.file.path,
        "xportcs/gallery"
      );

      // Clean up temp file
      fs.unlinkSync(req.file.path);

      const caption = req.body.caption || undefined;
      const order = Number(req.body.order) || 0;
      const altText = req.body.altText || undefined;

      const item = await prisma.galleryItem.create({
        data: {
          type: "IMAGE",
          url,
          caption,
          altText,
          order,
          // Store publicId in url metadata for deletion
          // (in real app, add publicId field to schema)
        },
      });

      // Store Cloudinary publicId for future deletion
      // We append it after creation using update
      await prisma.galleryItem.update({
        where: { id: item.id },
        data: { altText: altText || publicId }, // reuse altText as publicId store temporarily
      });

      res.status(201).json(ok({ ...item, publicId }, "Image uploaded"));
    } catch (err) {
      // Clean up temp file on error
      if (req.file?.path && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
      throw err;
    }
  }
);

// POST /api/gallery/video — attach YouTube URL
router.post("/video", requireAuth, async (req: Request, res: Response) => {
  const data = videoSchema.parse(req.body);

  const item = await prisma.galleryItem.create({
    data: {
      type: "VIDEO",
      url: data.url,
      caption: data.caption,
      order: data.order,
    },
  });

  res.status(201).json(ok(item, "Video added"));
});

// PATCH /api/gallery/:id
router.patch("/:id", requireAuth, async (req: Request, res: Response) => {
  const data = z
    .object({
      caption: z.string().max(300).optional(),
      altText: z.string().max(200).optional(),
      order: z.number().int().optional(),
      isActive: z.boolean().optional(),
    })
    .parse(req.body);

  const item = await prisma.galleryItem.update({
    where: { id: req.params.id },
    data,
  });

  res.json(ok(item, "Gallery item updated"));
});

// DELETE /api/gallery/:id
router.delete("/:id", requireAuth, async (req: Request, res: Response) => {
  const item = await prisma.galleryItem.findUnique({
    where: { id: req.params.id },
  });

  if (!item) {
    res.status(404).json(fail("Not found"));
    return;
  }

  // If it's a Cloudinary image, delete from cloud too
  if (item.type === "IMAGE" && item.altText) {
    try {
      await deleteImage(item.altText); // altText stores publicId
    } catch {
      console.warn("Could not delete from Cloudinary:", item.altText);
    }
  }

  await prisma.galleryItem.delete({ where: { id: req.params.id } });
  res.json(ok(null, "Gallery item deleted"));
});

export default router;
