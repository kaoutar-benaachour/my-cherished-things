import { rateLimit } from "./rateLimit.js";

// Slows down password guessing. Counted by IP address, not by email, so nobody
// can lock someone else out of their account.
export const loginRateLimit = rateLimit({
  max: 20,
  windowMs: 10 * 60 * 1000,
  key: (req) => req.ip ?? "unknown",
  message: "Too many sign-in attempts. Try again in a few minutes.",
});

export const registerRateLimit = rateLimit({
  max: 10,
  windowMs: 60 * 60 * 1000,
  key: (req) => req.ip ?? "unknown",
  message: "Too many accounts created from this connection. Try again later.",
});
