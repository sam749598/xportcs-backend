// src/middleware/auth.ts
// JWT verification middleware — protects admin routes

import { Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { AuthRequest } from "../types/index.js";
import { fail } from "../types/index.js";

export function requireAuth(
  req: AuthRequest,
  res: Response,
  next: NextFunction
) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json(fail("Unauthorized", "No token provided"));
    return;
  }

  const token = authHeader.split(" ")[1];

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET!) as {
      adminId: string;
    };
    req.adminId = payload.adminId;
    next();
  } catch {
    res.status(401).json(fail("Unauthorized", "Invalid or expired token"));
  }
}
