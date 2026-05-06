import jwt from "jsonwebtoken";

/**
 * generateToken
 *
 * Creates a signed JWT containing the user's id, email, and role.
 * Token expires in 7 days by default.
 *
 * @param {Object} payload
 * @param {string} payload.userId  - MongoDB _id of the user (or influencer)
 * @param {string} payload.email   - User's email address
 * @param {string} payload.role    - "admin" | "influencer" | "customer"
 * @param {string} [expiresIn]     - Optional override e.g. "1d", "30d" (default: "7d")
 * @returns {string}               - Signed JWT string
 *
 * Usage:
 *   import generateToken from "../utils/generateToken.js";
 *
 *   // In a login/register route handler:
 *   const token = generateToken({ userId: user._id, email: user.email, role: user.role });
 *
 *   // Option A — send as JSON (client stores in memory / localStorage)
 *   res.json({ token, user });
 *
 *   // Option B — send as httpOnly cookie (more secure, recommended)
 *   res
 *     .cookie("token", token, {
 *       httpOnly: true,              // not accessible via JS
 *       secure: process.env.NODE_ENV === "production",  // HTTPS only in prod
 *       sameSite: "strict",          // CSRF protection
 *       maxAge: 7 * 24 * 60 * 60 * 1000,  // 7 days in ms
 *     })
 *     .json({ user });
 */
export default function generateToken({ userId, email, role }, expiresIn = "7d") {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error(
      "JWT_SECRET is not defined. Set it in your .env file before generating tokens.",
    );
  }

  return jwt.sign(
    {
      userId,   // used to look up the user on protected routes
      email,    // included for convenience — avoids an extra DB call in some cases
      role,     // drives role-based access control (isAdmin, isInfluencer)
    },
    secret,
    { expiresIn },
  );
}
