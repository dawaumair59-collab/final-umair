import { Router } from "express";
import {
  createInfluencer,
  getAllInfluencers,
  getInfluencerStats,
  updateInfluencer,
  deactivateInfluencer,
  loginInfluencer,
  getMyStats,
} from "../controllers/influencerController.js";
import { authenticate, isAdmin, isInfluencer } from "../middleware/auth.js";

const router = Router();

// ===========================================================================
// PUBLIC ROUTES (no auth required)
// ===========================================================================

/**
 * POST /api/influencer/login
 * Public — influencer self-service login.
 *
 * Body:     { email, password }
 * Response: { success, token, influencer }
 *
 * The token carries role: "influencer" — used by isInfluencer middleware.
 */
router.post("/login", loginInfluencer);

// ===========================================================================
// INFLUENCER-ONLY ROUTES (requires valid influencer JWT)
// ===========================================================================

/**
 * GET /api/influencer/my-stats
 * Influencer only — returns the signed-in influencer's own profile + live stats.
 *
 * Response: {
 *   success, influencer,
 *   stats: { totalOrders, totalRevenue, commissionEarned, codeOrders, linkOrders },
 *   recentOrders: [...last 20 orders]
 * }
 *
 * NOTE: Defined before admin routes and /:id patterns to avoid shadowing.
 */
router.get("/my-stats", authenticate, isInfluencer, getMyStats);

// ===========================================================================
// ADMIN-ONLY ROUTES
// ===========================================================================

/**
 * POST /api/influencer/create
 * Admin only — create a new influencer account.
 *
 * Body: {
 *   name, email, password,
 *   promoCode,          e.g. "RAHUL10"
 *   discountPercent,    e.g. 10  (customer gets 10% off)
 *   affiliateSlug,      e.g. "rahul" (used in ?ref=rahul links)
 *   cookieDurationDays, e.g. 30  (optional, default: 30)
 *   commissionPercent,  e.g. 5   (influencer earns 5% of attributed revenue)
 *   notes?              internal admin notes
 * }
 *
 * Response: { success, message, influencer }
 */
router.post("/create", authenticate, isAdmin, createInfluencer);

/**
 * GET /api/influencer/all
 * Admin only — all influencers with live stats aggregated from Orders.
 *
 * Response: { success, count, influencers[] }
 */
router.get("/all", authenticate, isAdmin, getAllInfluencers);

/**
 * GET /api/influencer/:id/stats
 * Admin only — deep stats for one influencer:
 *   combined totals, promo/link breakdown, monthly chart, recent 20 orders.
 *
 * Response: { success, influencer, stats, monthlyBreakdown, recentOrders }
 */
router.get("/:id/stats", authenticate, isAdmin, getInfluencerStats);

/**
 * PUT /api/influencer/:id
 * Admin only — update any influencer field.
 * Send "password" (plain text) to trigger automatic re-hashing.
 *
 * Response: { success, message, influencer }
 */
router.put("/:id", authenticate, isAdmin, updateInfluencer);

/**
 * DELETE /api/influencer/:id
 * Admin only — soft-deactivate (isActive: false).
 * Promo code + affiliate link stop working immediately.
 * Order attribution history is preserved.
 *
 * Response: { success, message }
 */
router.delete("/:id", authenticate, isAdmin, deactivateInfluencer);

export default router;
