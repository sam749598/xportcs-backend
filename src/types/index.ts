// src/types/index.ts
// Shared types and API response helpers

import { Request } from "express";

// ── Authenticated request (after JWT middleware) ─────────
export interface AuthRequest extends Request {
  adminId?: string;
}

// ── Standard API response wrapper ───────────────────────
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

export function ok<T>(data: T, message?: string): ApiResponse<T> {
  return { success: true, data, message };
}

export function fail(error: string, message?: string): ApiResponse {
  return { success: false, error, message };
}

// ── Pagination ───────────────────────────────────────────
export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export function paginate<T>(
  items: T[],
  total: number,
  page: number,
  limit: number
): PaginatedResult<T> {
  return {
    items,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
}
