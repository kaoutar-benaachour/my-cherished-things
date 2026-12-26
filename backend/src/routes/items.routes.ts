import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { upload } from "../middleware/upload.js";
import { aiRateLimit } from "../middleware/aiRateLimit.js";
import { list, getOne, create, update, remove, removePhoto, suggest } from "../controllers/items.controller.js";

const router = Router();

router.use(requireAuth);

router.post("/suggest", aiRateLimit, upload.single("photo"), suggest);
router.get("/", list);
router.get("/:id", getOne);
router.post("/", upload.array("photos", 10), create);
router.put("/:id", upload.array("photos", 10), update);
router.delete("/:id", remove);
router.delete("/:id/photos/:photoId", removePhoto);

export default router;
