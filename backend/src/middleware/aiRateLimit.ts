import { Request, Response, NextFunction } from "express";
import { AppError } from "../lib/errors.js";

const TEN_MINUTES = 10 * 60 * 1000;
const ONE_DAY = 24 * 60 * 60 * 1000;
const limiters: Map<string, number[]>[] = [];

// Best-effort limits: counts live in memory, per server instance.
// Gemini's own free quota is the hard limit, and it never bills.
function rateLimit(options: { max: number; windowMs: number; key: (req: Request) => string; message: string }) {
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

// Signed-in users: 20 requests per 10 minutes each, shared by all AI features.
export const aiRateLimit = rateLimit({
  max: 20,
  windowMs: TEN_MINUTES,
  key: (req) => req.user!.userId,
  message: "You have used the AI features a lot just now. Try again in a few minutes.",
});

// Demo visitors have no account, so they are counted by IP address.
const demoPerVisitor = rateLimit({
  max: 15,
  windowMs: TEN_MINUTES,
  key: (req) => req.ip ?? "unknown",
  message: "You have used the AI features a lot just now. Try again in a few minutes.",
});

// All demo visitors together, so the demo never uses up the quota real accounts need.
const demoDailyCap = rateLimit({
  max: 250,
  windowMs: ONE_DAY,
  key: () => "all-demo-visitors",
  message: "The demo has used its AI requests for today. Create an account to keep using AI, or come back tomorrow.",
});

export const demoAiRateLimit = [demoPerVisitor, demoDailyCap];

// Used by the tests to start each test with no history.
export function resetAiRateLimit() {
  for (const recent of limiters) recent.clear();
}
