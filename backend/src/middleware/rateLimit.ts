import { Request, Response, NextFunction } from "express";
import { AppError } from "../lib/errors.js";

const limiters: Map<string, number[]>[] = [];

// Best-effort limits: counts live in memory, per server instance.
export function rateLimit(options: { max: number; windowMs: number; key: (req: Request) => string; message: string }) {
  const recent = new Map<string, number[]>();
  limiters.push(recent);

  return (req: Request, _res: Response, next: NextFunction) => {
    const key = options.key(req);
    const now = Date.now();
    const timestamps = (recent.get(key) ?? []).filter((t) => now - t < options.windowMs);

    if (timestamps.length >= options.max) {
      throw new AppError(429, options.message);
    }

    timestamps.push(now);
    recent.set(key, timestamps);
    next();
  };
}

// Used by the tests to start each test with no history.
export function resetRateLimits() {
  for (const recent of limiters) recent.clear();
}
