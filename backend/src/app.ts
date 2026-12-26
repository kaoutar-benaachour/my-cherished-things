import express from "express";
import cors from "cors";
import path from "path";
import { env } from "./config/env.js";
import { errorHandler } from "./middleware/errorHandler.js";
import authRoutes from "./routes/auth.routes.js";
import itemsRoutes from "./routes/items.routes.js";
import demoRoutes from "./routes/demo.routes.js";
import prisma from "./lib/prisma.js";

const app = express();

// Behind Vercel's proxy, trust the one hop it adds, so req.ip is the visitor's
// address (used to rate limit demo visitors) and cannot be faked by the client.
app.set("trust proxy", 1);

// Middleware
app.use(
  cors({
    origin: env.CORS_ORIGIN
      ? env.CORS_ORIGIN.split(",")
      : ["http://localhost:8080", "http://localhost:5173"],
    credentials: true,
  })
);
app.use(express.json());

// Serve uploaded photos in local storage mode
app.use("/uploads", express.static(path.resolve("uploads")));

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/items", itemsRoutes);
app.use("/api/demo", demoRoutes);

// Health check. It queries the database, so it reports a real outage, and the
// scheduled call in vercel.json keeps the free Supabase project from pausing.
app.get("/api/health", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: "ok", database: "ok" });
  } catch {
    res.status(503).json({ status: "error", database: "unreachable" });
  }
});

// Error handler (must be last)
app.use(errorHandler);

export default app;
