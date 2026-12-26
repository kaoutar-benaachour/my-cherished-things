import { Router } from "express";
import { upload } from "../middleware/upload.js";
import { demoAiRateLimit } from "../middleware/aiRateLimit.js";
import { searchFilters, suggest } from "../controllers/items.controller.js";

// The AI features for demo mode, without sign-in. They never touch the
// database: demo items live in the visitor's browser.
const router = Router();

router.post("/suggest", demoAiRateLimit, upload.single("photo"), suggest);
router.post("/search", demoAiRateLimit, searchFilters);

export default router;
