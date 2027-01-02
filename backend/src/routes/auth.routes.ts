import { Router } from "express";
import { register, login, refresh, logout } from "../controllers/auth.controller.js";
import { requireAuth } from "../middleware/auth.js";
import { loginRateLimit, registerRateLimit } from "../middleware/authRateLimit.js";

const router = Router();

router.post("/register", registerRateLimit, register);
router.post("/login", loginRateLimit, login);
router.post("/refresh", refresh);
router.post("/logout", requireAuth, logout);

export default router;
