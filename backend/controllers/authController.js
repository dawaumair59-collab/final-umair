import bcrypt from "bcryptjs";
import User from "../models/User.js";
import Influencer from "../models/Influencer.js";
import generateToken from "../utils/generateToken.js";

// Shared cookie options — token lives for 7 days
const COOKIE_OPTIONS = {
  httpOnly: true,                                         // not readable by JS
  secure: process.env.NODE_ENV === "production",          // HTTPS only in prod
  sameSite: "strict",                                     // CSRF protection
  maxAge: 7 * 24 * 60 * 60 * 1000,                      // 7 days in ms
};

// ---------------------------------------------------------------------------
// POST /api/auth/register
// Customer self-registration only.
// Admins and influencers are created manually or via a separate admin route.
// ---------------------------------------------------------------------------
export async function register(req, res) {
  try {
    const { name, email, password, phone } = req.body;

    // --- Validate required fields ---
    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Name, email, and password are required.",
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 6 characters.",
      });
    }

    // --- Check for existing account (Users + Influencers share the same email space) ---
    const [existingUser, existingInfluencer] = await Promise.all([
      User.findOne({ email }),
      Influencer.findOne({ email }),
    ]);

    if (existingUser || existingInfluencer) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }

    // --- Hash password ---
    const salt = await bcrypt.genSalt(12);
    const passwordHash = await bcrypt.hash(password, salt);

    // --- Create customer ---
    const user = await User.create({
      name,
      email,
      passwordHash,
      phone: phone ?? null,
      role: "customer",
    });

    // --- Generate token ---
    const token = generateToken({ userId: user._id, email: user.email, role: user.role });

    res
      .status(201)
      .cookie("token", token, COOKIE_OPTIONS)
      .json({
        success: true,
        message: "Account created successfully.",
        token,
        user,
      });
  } catch (err) {
    console.error("Register error:", err);
    res.status(500).json({ success: false, message: "Registration failed. Please try again." });
  }
}

// ---------------------------------------------------------------------------
// POST /api/auth/login
// Works for all three roles: customer, admin (via User model), influencer.
// Login order: check User collection first, then Influencer collection.
// ---------------------------------------------------------------------------
export async function login(req, res) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required.",
      });
    }

    let account = null;
    let role = null;

    // --- 1. Look in User collection (handles customer + admin roles) ---
    const user = await User.findOne({ email }).select("+passwordHash");
    if (user) {
      if (!user.isActive) {
        return res.status(403).json({
          success: false,
          message: "Your account has been suspended. Please contact support.",
        });
      }
      const match = await bcrypt.compare(password, user.passwordHash);
      if (!match) {
        return res.status(401).json({ success: false, message: "Invalid email or password." });
      }
      account = user;
      role = user.role; // "customer" or "admin"
    }

    // --- 2. If not found in User, try Influencer collection ---
    if (!account) {
      const influencer = await Influencer.findOne({ email }).select("+passwordHash");
      if (influencer) {
        if (!influencer.isActive) {
          return res.status(403).json({
            success: false,
            message: "Your influencer account is currently inactive. Please contact us.",
          });
        }
        const match = await bcrypt.compare(password, influencer.passwordHash);
        if (!match) {
          return res.status(401).json({ success: false, message: "Invalid email or password." });
        }
        account = influencer;
        role = "influencer";
      }
    }

    // --- 3. No account found at all ---
    if (!account) {
      // Deliberate vague message — don't reveal whether the email exists
      return res.status(401).json({ success: false, message: "Invalid email or password." });
    }

    // --- Generate token ---
    const token = generateToken({ userId: account._id, email: account.email, role });

    // Strip passwordHash from the response object
    const accountObj = account.toJSON();

    res
      .status(200)
      .cookie("token", token, COOKIE_OPTIONS)
      .json({
        success: true,
        message: "Logged in successfully.",
        token,
        role,
        user: accountObj,
      });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ success: false, message: "Login failed. Please try again." });
  }
}

// ---------------------------------------------------------------------------
// POST /api/auth/logout
// Clears the httpOnly auth cookie.
// Clients storing the token in memory/localStorage should discard it themselves.
// ---------------------------------------------------------------------------
export function logout(_req, res) {
  res
    .status(200)
    .clearCookie("token", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
    })
    .json({ success: true, message: "Logged out successfully." });
}

// ---------------------------------------------------------------------------
// GET /api/auth/me
// Protected — requires authenticate middleware.
// Returns the full profile of the currently logged-in user or influencer.
// ---------------------------------------------------------------------------
export async function getMe(req, res) {
  try {
    const { userId, role } = req.user;

    let account = null;

    if (role === "influencer") {
      // Fetch from Influencer collection, exclude sensitive fields
      account = await Influencer.findById(userId).select(
        "-passwordHash -resetPasswordToken -resetPasswordExpiry",
      );
    } else {
      // "customer" or "admin" — fetch from User collection
      account = await User.findById(userId)
        .select("-passwordHash -resetPasswordToken -resetPasswordExpiry")
        .populate("wishlist", "name slug images price discountPrice");
    }

    if (!account) {
      return res.status(404).json({
        success: false,
        message: "Account not found. It may have been deleted.",
      });
    }

    res.status(200).json({ success: true, role, user: account });
  } catch (err) {
    console.error("GetMe error:", err);
    res.status(500).json({ success: false, message: "Failed to fetch user profile." });
  }
}
