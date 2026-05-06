import jwt from "jsonwebtoken";

/**
 * Extracts the JWT token from the request.
 * Checks the Authorization header first, then falls back to the httpOnly cookie.
 *
 * Header format:  Authorization: Bearer <token>
 * Cookie name:    token
 */
function extractToken(req) {
  const authHeader = req.headers["authorization"];
  if (authHeader?.startsWith("Bearer ")) {
    return authHeader.slice(7);
  }
  if (req.cookies?.token) {
    return req.cookies.token;
  }
  return null;
}

/**
 * authenticate
 *
 * Requires any logged-in user (customer, admin, or influencer).
 * Verifies the JWT and attaches the decoded payload to req.user.
 *
 * req.user shape:
 *   { userId, email, role, iat, exp }
 */
export function authenticate(req, res, next) {
  const token = extractToken(req);

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Access denied. No token provided. Please log in.",
    });
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    return res.status(500).json({
      success: false,
      message: "Server configuration error: JWT secret is not set.",
    });
  }

  try {
    const decoded = jwt.verify(token, secret);
    req.user = decoded;
    next();
  } catch (err) {
    if (err.name === "TokenExpiredError") {
      return res.status(401).json({
        success: false,
        message: "Session expired. Please log in again.",
      });
    }
    return res.status(401).json({
      success: false,
      message: "Invalid token. Please log in again.",
    });
  }
}

/**
 * isAdmin
 *
 * Must be used AFTER authenticate.
 * Blocks access for any role other than "admin".
 *
 * Usage:
 *   router.delete("/products/:id", authenticate, isAdmin, deleteProduct);
 */
export function isAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: "Not authenticated. Use authenticate middleware before isAdmin.",
    });
  }

  if (req.user.role !== "admin") {
    return res.status(403).json({
      success: false,
      message: "Forbidden. Admin access required.",
    });
  }

  next();
}

/**
 * isInfluencer
 *
 * Must be used AFTER authenticate.
 * Allows access only for the "influencer" role.
 * Admins are intentionally excluded — use isAdmin separately for admin routes.
 *
 * Usage:
 *   router.get("/influencer/stats", authenticate, isInfluencer, getStats);
 */
export function isInfluencer(req, res, next) {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: "Not authenticated. Use authenticate middleware before isInfluencer.",
    });
  }

  if (req.user.role !== "influencer") {
    return res.status(403).json({
      success: false,
      message: "Forbidden. Influencer access required.",
    });
  }

  next();
}

/**
 * isAdminOrInfluencer
 *
 * Convenience guard — allows both admins and influencers.
 * Useful for routes that are shared between both roles.
 *
 * Usage:
 *   router.get("/dashboard", authenticate, isAdminOrInfluencer, getDashboard);
 */
export function isAdminOrInfluencer(req, res, next) {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: "Not authenticated.",
    });
  }

  if (!["admin", "influencer"].includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      message: "Forbidden. Admin or Influencer access required.",
    });
  }

  next();
}
