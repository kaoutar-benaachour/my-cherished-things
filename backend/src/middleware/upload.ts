import multer from "multer";
import { AppError } from "../lib/errors.js";

// Keep files in memory so they can be forwarded to Supabase Storage or saved locally.
const storage = multer.memoryStorage();

export const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB per file
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith("image/")) {
      cb(null, true);
    } else {
      cb(new AppError(400, "Only image files are allowed"));
    }
  },
});
