// src/middleware/errorHandler.ts
// Global Express error handler

import { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";
import { fail } from "../types/index.js";

export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
) {
  console.error("❌ Error:", err.message);

  // Zod validation errors
  if (err instanceof ZodError) {
    res.status(400).json({
      success: false,
      error: "Validation failed",
      details: err.errors.map((e) => ({
        field: e.path.join("."),
        message: e.message,
      })),
    });
    return;
  }

  // Prisma unique constraint
  if (err.message.includes("Unique constraint")) {
    res.status(409).json(fail("Conflict", "A record with this value already exists"));
    return;
  }

  // Default 500
  res.status(500).json(fail("Internal server error"));
}
