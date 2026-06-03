// src/app.ts
// xportcs — Creative Solution · Express API entry point

import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";

// Route modules
import authRouter from "./modules/auth/auth.router.js";
import blogRouter from "./modules/blog/blog.router.js";
import productRouter from "./modules/product/product.router.js";
import galleryRouter from "./modules/gallery/gallery.router.js";
import contactRouter from "./modules/contact/contact.router.js";
import rfqRouter from "./modules/rfq/rfq.router.js";

// Middleware
import { errorHandler } from "./middleware/errorHandler.js";

const app = express();
const PORT = process.env.PORT || 4000;

// ── Security headers ─────────────────────────────────────
app.use(helmet());

// ── CORS ─────────────────────────────────────────────────
app.use(
  cors({
    origin: [
      process.env.FRONTEND_URL || "http://localhost:3000",
      "https://xportcs.com",
      "https://www.xportcs.com",
    ],
    credentials: true,
    methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// ── Body parsing ─────────────────────────────────────────
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

// ── Global rate limiter ──────────────────────────────────
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200,
  message: { success: false, error: "Too many requests, please try again later" },
  standardHeaders: true,
  legacyHeaders: false,
});
app.use(globalLimiter);

// ── Stricter rate limiter for public forms ───────────────
const formLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 10,
  message: { success: false, error: "Too many submissions, please try again later" },
});

// ── Health check ─────────────────────────────────────────
app.get("/health", (_req, res) => {
  res.json({
    status: "ok",
    service: "xportcs-api",
    timestamp: new Date().toISOString(),
  });
});

// ── API Routes ───────────────────────────────────────────
app.use("/api/auth", authRouter);
app.use("/api/blog", blogRouter);
app.use("/api/products", productRouter);
app.use("/api/gallery", galleryRouter);
app.use("/api/contact", formLimiter, contactRouter);
app.use("/api/rfq", formLimiter, rfqRouter);

// ── 404 handler ──────────────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({ success: false, error: "Route not found" });
});

// ── Global error handler ─────────────────────────────────
app.use(errorHandler);

// ── Start server ─────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`
  ╔═══════════════════════════════════╗
  ║  xportcs API · Creative Solution  ║
  ║  http://localhost:${PORT}             ║
  ║  ENV: ${process.env.NODE_ENV?.padEnd(27)}║
  ╚═══════════════════════════════════╝
  `);
});

export default app;
