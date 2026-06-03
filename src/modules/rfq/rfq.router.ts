// src/modules/rfq/rfq.router.ts
// Public: POST inquiry/RFQ | Admin: GET/update status

import { Router, Request, Response } from "express";
import { z } from "zod";
import { prisma } from "../../lib/prisma.js";
import {
  sendEmail,
  rfqOwnerTemplate,
  rfqAutoReplyTemplate,
} from "../../lib/email.js";
import { requireAuth } from "../../middleware/auth.js";
import { ok, fail, paginate } from "../../types/index.js";

const router = Router();

const rfqSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  company: z.string().max(100).optional(),
  country: z.string().min(2).max(100),
  phone: z.string().max(30).optional(),
  productName: z.string().min(2).max(200),
  quantity: z.string().max(100).optional(),
  targetPrice: z.string().max(100).optional(),
  deliveryPort: z.string().max(200).optional(),
  additionalInfo: z.string().max(2000).optional(),
});

// ────────────────────────────────────────────────────────
// PUBLIC
// ────────────────────────────────────────────────────────

// POST /api/rfq
router.post("/", async (req: Request, res: Response) => {
  const data = rfqSchema.parse(req.body);

  const inquiry = await prisma.inquiry.create({ data });

  // Fire emails in background
  Promise.all([
    sendEmail({
      to: process.env.OWNER_EMAIL!,
      subject: `🚢 New RFQ: ${data.productName} — ${data.name} (${data.country})`,
      html: rfqOwnerTemplate(data),
      replyTo: data.email,
    }),
    sendEmail({
      to: data.email,
      subject: "Your inquiry received — Creative Solution (xportcs)",
      html: rfqAutoReplyTemplate(data.name, data.productName),
    }),
  ]).catch((err) => console.error("RFQ email error:", err));

  res.status(201).json(ok(inquiry, "Inquiry submitted successfully"));
});

// ────────────────────────────────────────────────────────
// ADMIN
// ────────────────────────────────────────────────────────

// GET /api/rfq
router.get("/", requireAuth, async (req: Request, res: Response) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Number(req.query.limit) || 20);
  const skip = (page - 1) * limit;
  const status = req.query.status as string | undefined;
  const unreadOnly = req.query.unread === "true";

  const where = {
    ...(status ? { status: status as "NEW" | "REVIEWING" | "RESPONDED" | "CLOSED" } : {}),
    ...(unreadOnly ? { isRead: false } : {}),
  };

  const [inquiries, total] = await Promise.all([
    prisma.inquiry.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
    }),
    prisma.inquiry.count({ where }),
  ]);

  res.json(ok(paginate(inquiries, total, page, limit)));
});

// GET /api/rfq/:id
router.get("/:id", requireAuth, async (req: Request, res: Response) => {
  const inquiry = await prisma.inquiry.findUnique({
    where: { id: req.params.id },
  });
  if (!inquiry) {
    res.status(404).json(fail("Not found"));
    return;
  }
  // Auto-mark read
  if (!inquiry.isRead) {
    await prisma.inquiry.update({
      where: { id: req.params.id },
      data: { isRead: true },
    });
  }
  res.json(ok(inquiry));
});

// PATCH /api/rfq/:id/status
router.patch("/:id/status", requireAuth, async (req: Request, res: Response) => {
  const { status } = z
    .object({
      status: z.enum(["NEW", "REVIEWING", "RESPONDED", "CLOSED"]),
    })
    .parse(req.body);

  const inquiry = await prisma.inquiry.update({
    where: { id: req.params.id },
    data: { status, isRead: true },
  });

  res.json(ok(inquiry, "Status updated"));
});

// DELETE /api/rfq/:id
router.delete("/:id", requireAuth, async (req: Request, res: Response) => {
  const exists = await prisma.inquiry.findUnique({
    where: { id: req.params.id },
  });
  if (!exists) {
    res.status(404).json(fail("Not found"));
    return;
  }
  await prisma.inquiry.delete({ where: { id: req.params.id } });
  res.json(ok(null, "Inquiry deleted"));
});

export default router;
