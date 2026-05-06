import { Router } from "express";
import { register, login, logout, getMe } from "../controllers/authController.js";
import { authenticate } from "../middleware/auth.js";

const router = Router();

/**
 * POST /api/auth/register
 * Public — customer self-registration.
 * Body: { name, email, password, phone? }
 * Returns: { success, token, user }
 */
router.post("/register", register);

/**
 * POST /api/auth/login
 * Public — works for customer, admin, and influencer accounts.
 * Body: { email, password }
 * Returns: { success, token, role, user }
 */
router.post("/login", login);

/**
 * POST /api/auth/logout
 * Public — clears the httpOnly auth cookie.
 * Returns: { success, message }
 */
router.post("/logout", logout);

/**
 * GET /api/auth/me
 * Protected — requires a valid JWT (header or cookie).
 * Returns: { success, role, user }
 *
 * For customers:  User document with wishlist populated
 * For admins:     User document
 * For influencers: Influencer document
 */
router.get("/me", authenticate, getMe);

export default router;
