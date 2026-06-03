// src/modules/contact/contact.router.ts
// Public: POST contact form | Admin: GET/mark-read messages

import { Router, Request, Response } from "express";
import { z } from "zod";
import { prisma } from "../../lib/prisma.js";
import {
  sendEmail,
  contactOwnerTemplate,
  contactAutoReplyTemplate,
} from "../../lib/email.js";
import { requireAuth } from "../../middleware/auth.js";
import { ok, fail, paginate } from "../../types/index.js";

const router = Router();

const contactSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  company: z.string().max(100).optional(),
  country: z.string().max(100).optional(),
  phone: z.string().max(30).optional(),
  subject: z.string().max(200).optional(),
  message: z.string().min(10).max(2000),
});

// ────────────────────────────────────────────────────────
// PUBLIC
// ────────────────────────────────────────────────────────

// POST /api/contact
router.post("/", async (req: Request, res: Response) => {
  const data = contactSchema.parse(req.body);

  // Save to DB
  const message = await prisma.contactMessage.create({ data });

  // Fire emails in background (don't block response)
  Promise.all([
    // Email to owner
    sendEmail({
      to: process.env.OWNER_EMAIL!,
      subject: `📬 New Contact: ${data.name} — ${data.subject || "xportcs.com"}`,
      html: contactOwnerTemplate(data),
      replyTo: data.email,
    }),
    // Auto-reply to sender
    sendEmail({
      to: data.email,
      subject: "We received your message — Creative Solution (xportcs)",
      html: contactAutoReplyTemplate(data.name),
    }),
  ]).catch((err) => console.error("Email send error:", err));

  res.status(201).json(ok(message, "Message sent successfully"));
});

// ────────────────────────────────────────────────────────
// ADMIN
// ────────────────────────────────────────────────────────

// GET /api/contact — all messages (paginated)
router.get("/", requireAuth, async (req: Request, res: Response) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Number(req.query.limit) || 20);
  const skip = (page - 1) * limit;
  const unreadOnly = req.query.unread === "true";

  const where = unreadOnly ? { isRead: false } : {};

  const [messages, total] = await Promise.all([
    prisma.contactMessage.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
    }),
    prisma.contactMessage.count({ where }),
  ]);

  res.json(ok(paginate(messages, total, page, limit)));
});

// PATCH /api/contact/:id/read — mark as read
router.patch("/:id/read", requireAuth, async (req: Request, res: Response) => {
  const message = await prisma.contactMessage.update({
    where: { id: req.params.id },
    data: { isRead: true },
  });
  res.json(ok(message, "Marked as read"));
});

// DELETE /api/contact/:id
router.delete("/:id", requireAuth, async (req: Request, res: Response) => {
  const exists = await prisma.contactMessage.findUnique({
    where: { id: req.params.id },
  });
  if (!exists) {
    res.status(404).json(fail("Not found"));
    return;
  }
  await prisma.contactMessage.delete({ where: { id: req.params.id } });
  res.json(ok(null, "Message deleted"));
});

export default router;
