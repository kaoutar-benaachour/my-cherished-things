import { Request, Response, NextFunction } from "express";
import multer from "multer";
import { AppError } from "../lib/errors.js";

export function errorHandler(err: Error, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({ error: err.message });
    return;
  }

  // Upload limits, such as a file over 10 MB, are client errors.
  if (err instanceof multer.MulterError) {
    res.status(400).json({ error: err.message });
    return;
  }

  console.error("Unhandled error:", err);
  res.status(500).json({ error: "Internal server error" });
}
