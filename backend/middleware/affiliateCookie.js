/**
 * affiliateCookie middleware
 *
 * Runs on every request. If a ?ref= query param is present and valid,
 * sets an httpOnly "affiliateRef" cookie that persists for the influencer's
 * configured cookieDurationDays (default: 30 days).
 *
 * The cookie is later read by placeOrder to attribute the sale.
 *
 * Mount BEFORE your API routes in app.js:
 *   import affiliateCookie from "./middleware/affiliateCookie.js";
 *   app.use(affiliateCookie);
 */

import Influencer from "../models/Influencer.js";

const COOKIE_NAME          = "affiliateRef";
const DEFAULT_DURATION_DAYS = 30;

export default async function affiliateCookie(req, res, next) {
  const ref = req.query?.ref;

  // Only act when ?ref= is present in the URL
  if (!ref || typeof ref !== "string") return next();

  const slug = ref.trim().toLowerCase();

  // Basic slug format guard — avoid unnecessary DB hits on garbage input
  if (!/^[a-z0-9-]{1,50}$/.test(slug)) return next();

  // Don't overwrite a cookie that already points to the same slug
  if (req.cookies?.[COOKIE_NAME] === slug) return next();

  try {
    // Verify the slug belongs to an active influencer and get their cookie duration
    const influencer = await Influencer.findOne(
      { affiliateSlug: slug, isActive: true },
      { cookieDurationDays: 1 },
    ).lean();

    if (!influencer) return next(); // unknown or inactive slug — ignore silently

    const durationDays = influencer.cookieDurationDays ?? DEFAULT_DURATION_DAYS;
    const maxAge       = durationDays * 24 * 60 * 60 * 1000; // ms

    res.cookie(COOKIE_NAME, slug, {
      httpOnly: true,                                         // not readable by JS
      secure:   process.env.NODE_ENV === "production",        // HTTPS only in prod
      sameSite: "lax",                                        // allow cross-site GET (affiliate links)
      maxAge,
    });

    // Also expose the slug in the response header so the frontend can pick
    // it up on the first request and store it in sessionStorage as a backup
    res.setHeader("X-Affiliate-Ref", slug);
  } catch (err) {
    // Never let affiliate tracking break the main request
    console.error("affiliateCookie middleware error:", err.message);
  }

  next();
}

/**
 * readAffiliateCookie(req)
 *
 * Helper used in order controllers to read the affiliate slug.
 * Returns the cookie value, or null if absent.
 *
 * Usage in placeOrder:
 *   const affiliateSlug = req.body.affiliateSlug ?? readAffiliateCookie(req);
 */
export function readAffiliateCookie(req) {
  return req.cookies?.[COOKIE_NAME] ?? null;
}

/**
 * clearAffiliateCookie(res)
 *
 * Call this after a successful order placement to remove the cookie.
 * One conversion per cookie — prevents double-attribution on repeat orders.
 */
export function clearAffiliateCookie(res) {
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    secure:   process.env.NODE_ENV === "production",
    sameSite: "lax",
  });
}
