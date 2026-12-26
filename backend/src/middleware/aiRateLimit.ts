import { Request, Response, NextFunction } from "express";
import { AppError } from "../lib/errors.js";

const WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const MAX_REQUESTS = 10;
const recent = new Map<string, number[]>();

// Best-effort limit: counts live in memory, per server instance.
// Gemini's own quota is the hard limit.
export function aiRateLimit(req: Request, _res: Response, next: NextFunction) {
  const userId = req.user!.userId;
  const now = Date.now();
  const timestamps = (recent.get(userId) ?? []).filter((t) => now - t < WINDOW_MS);

  if (timestamps.length >= MAX_REQUESTS) {
    throw new AppError(429, "You have used AI suggestions a lot just now. Try again in a few minutes.");
  }

  timestamps.push(now);
  recent.set(userId, timestamps);
  next();
}

// Used by the tests to start each test with no history.
export function resetAiRateLimit() {
  recent.clear();
}
