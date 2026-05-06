import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import Influencer from "../models/Influencer.js";
import Order from "../models/Order.js";

// ---------------------------------------------------------------------------
// Shared aggregation helper
// Builds live stats for one influencer from the Orders collection.
// ---------------------------------------------------------------------------
async function buildStats(influencerId, commissionPercent) {
  const [promoStats, linkStats] = await Promise.all([
    // Orders attributed via promo code
    Order.aggregate([
      {
        $match: {
          influencerId,
          attributionSource: "promo_code",
        },
      },
      {
        $group: {
          _id:           null,
          orders:        { $sum: 1 },
          revenue:       { $sum: "$totalAmount" },
          discountGiven: { $sum: "$discountAmount" },
        },
      },
    ]),
    // Orders attributed via affiliate link
    Order.aggregate([
      {
        $match: {
          influencerId,
          attributionSource: "affiliate_link",
        },
      },
      {
        $group: {
          _id:     null,
          orders:  { $sum: 1 },
          revenue: { $sum: "$totalAmount" },
        },
      },
    ]),
  ]);

  const promo = promoStats[0] ?? { orders: 0, revenue: 0, discountGiven: 0 };
  const link  = linkStats[0]  ?? { orders: 0, revenue: 0 };

  const totalOrders   = promo.orders  + link.orders;
  const totalRevenue  = promo.revenue + link.revenue;
  const commissionEarned = Math.round(totalRevenue * (commissionPercent / 100) * 100) / 100;

  return {
    totalOrders,
    totalRevenue,
    commissionEarned,
    codeOrders: {
      count:        promo.orders,
      revenue:      promo.revenue,
      discountGiven: promo.discountGiven,
    },
    linkOrders: {
      count:   link.orders,
      revenue: link.revenue,
    },
  };
}

// ---------------------------------------------------------------------------
// POST /api/influencer/create  (admin)
// ---------------------------------------------------------------------------
export async function createInfluencer(req, res) {
  try {
    const {
      name,
      email,
      password,
      promoCode,
      discountPercent,
      affiliateSlug,
      cookieDurationDays,
      commissionPercent,
      notes,
    } = req.body;

    if (!name || !email || !password || !promoCode || !affiliateSlug ||
        discountPercent === undefined || commissionPercent === undefined) {
      return res.status(400).json({
        success: false,
        message: "name, email, password, promoCode, affiliateSlug, discountPercent, and commissionPercent are all required.",
      });
    }

    // Duplicate checks — give clear field-specific errors
    const [emailTaken, promoTaken, slugTaken] = await Promise.all([
      Influencer.findOne({ email: email.toLowerCase() }),
      Influencer.findOne({ promoCode: promoCode.toUpperCase() }),
      Influencer.findOne({ affiliateSlug: affiliateSlug.toLowerCase() }),
    ]);

    if (emailTaken)  return res.status(409).json({ success: false, message: `Email "${email}" is already registered.` });
    if (promoTaken)  return res.status(409).json({ success: false, message: `Promo code "${promoCode.toUpperCase()}" is already taken.` });
    if (slugTaken)   return res.status(409).json({ success: false, message: `Affiliate slug "${affiliateSlug.toLowerCase()}" is already taken.` });

    const salt         = await bcrypt.genSalt(12);
    const passwordHash = await bcrypt.hash(password, salt);

    const influencer = await Influencer.create({
      name,
      email,
      passwordHash,
      promoCode,
      discountPercent,
      affiliateSlug,
      cookieDurationDays: cookieDurationDays ?? 30,
      commissionPercent,
      notes: notes ?? null,
    });

    res.status(201).json({ success: true, message: "Influencer created.", influencer });
  } catch (err) {
    if (err.name === "ValidationError") {
      const messages = Object.values(err.errors).map((e) => e.message);
      return res.status(400).json({ success: false, message: messages.join(" ") });
    }
    console.error("createInfluencer error:", err);
    res.status(500).json({ success: false, message: "Failed to create influencer." });
  }
}

// ---------------------------------------------------------------------------
// GET /api/influencer/all  (admin)
// Returns every influencer with live stats appended.
// ---------------------------------------------------------------------------
export async function getAllInfluencers(req, res) {
  try {
    const influencers = await Influencer.find().sort({ createdAt: -1 }).lean();

    // Run all stat aggregations in parallel — one per influencer
    const withStats = await Promise.all(
      influencers.map(async (inf) => {
        const stats = await buildStats(inf._id, inf.commissionPercent);
        return { ...inf, stats };
      }),
    );

    res.status(200).json({ success: true, count: withStats.length, influencers: withStats });
  } catch (err) {
    console.error("getAllInfluencers error:", err);
    res.status(500).json({ success: false, message: "Failed to fetch influencers." });
  }
}

// ---------------------------------------------------------------------------
// GET /api/influencer/:id/stats  (admin)
// Detailed stats + recent 20 orders for one influencer.
// ---------------------------------------------------------------------------
export async function getInfluencerStats(req, res) {
  try {
    const influencer = await Influencer.findById(req.params.id).lean();
    if (!influencer) {
      return res.status(404).json({ success: false, message: "Influencer not found." });
    }

    const [stats, recentOrders] = await Promise.all([
      buildStats(influencer._id, influencer.commissionPercent),
      Order.find({ influencerId: influencer._id })
        .sort({ createdAt: -1 })
        .limit(20)
        .select("orderId orderStatus paymentMethod totalAmount discountAmount attributionSource promoCodeUsed affiliateSlugUsed createdAt")
        .lean(),
    ]);

    // Monthly revenue breakdown for charting
    const monthlyBreakdown = await Order.aggregate([
      { $match: { influencerId: influencer._id } },
      {
        $group: {
          _id: {
            year:  { $year:  "$createdAt" },
            month: { $month: "$createdAt" },
          },
          orders:  { $sum: 1 },
          revenue: { $sum: "$totalAmount" },
        },
      },
      { $sort: { "_id.year": 1, "_id.month": 1 } },
      {
        $project: {
          _id:     0,
          month:   {
            $concat: [
              { $toString: "$_id.year" }, "-",
              {
                $cond: [
                  { $lt: ["$_id.month", 10] },
                  { $concat: ["0", { $toString: "$_id.month" }] },
                  { $toString: "$_id.month" },
                ],
              },
            ],
          },
          orders:  1,
          revenue: 1,
        },
      },
    ]);

    res.status(200).json({
      success: true,
      influencer: {
        id:                influencer._id,
        name:              influencer.name,
        email:             influencer.email,
        promoCode:         influencer.promoCode,
        affiliateSlug:     influencer.affiliateSlug,
        discountPercent:   influencer.discountPercent,
        commissionPercent: influencer.commissionPercent,
        cookieDurationDays: influencer.cookieDurationDays,
        isActive:          influencer.isActive,
        createdAt:         influencer.createdAt,
      },
      stats,
      monthlyBreakdown,
      recentOrders,
    });
  } catch (err) {
    console.error("getInfluencerStats error:", err);
    res.status(500).json({ success: false, message: "Failed to fetch influencer stats." });
  }
}

// ---------------------------------------------------------------------------
// PUT /api/influencer/:id  (admin)
// Update any influencer fields. Password is re-hashed if provided.
// ---------------------------------------------------------------------------
export async function updateInfluencer(req, res) {
  try {
    const updates = { ...req.body };

    // Never allow direct passwordHash writes via this endpoint
    delete updates.passwordHash;

    // If a new plain-text password is provided, hash it
    if (updates.password) {
      const salt         = await bcrypt.genSalt(12);
      updates.passwordHash = await bcrypt.hash(updates.password, salt);
      delete updates.password;
    }

    // Conflict checks for unique fields being changed
    const { id } = req.params;
    const checks = [];

    if (updates.promoCode) {
      checks.push(
        Influencer.findOne({ promoCode: updates.promoCode.toUpperCase(), _id: { $ne: id } })
          .then((doc) => doc ? `Promo code "${updates.promoCode.toUpperCase()}" is already taken.` : null),
      );
    }
    if (updates.affiliateSlug) {
      checks.push(
        Influencer.findOne({ affiliateSlug: updates.affiliateSlug.toLowerCase(), _id: { $ne: id } })
          .then((doc) => doc ? `Affiliate slug "${updates.affiliateSlug.toLowerCase()}" is already taken.` : null),
      );
    }
    if (updates.email) {
      checks.push(
        Influencer.findOne({ email: updates.email.toLowerCase(), _id: { $ne: id } })
          .then((doc) => doc ? `Email "${updates.email}" is already registered.` : null),
      );
    }

    if (checks.length) {
      const conflicts = (await Promise.all(checks)).filter(Boolean);
      if (conflicts.length) {
        return res.status(409).json({ success: false, message: conflicts.join(" ") });
      }
    }

    const influencer = await Influencer.findByIdAndUpdate(
      id,
      { $set: updates },
      { new: true, runValidators: true },
    );

    if (!influencer) {
      return res.status(404).json({ success: false, message: "Influencer not found." });
    }

    res.status(200).json({ success: true, message: "Influencer updated.", influencer });
  } catch (err) {
    if (err.name === "ValidationError") {
      const messages = Object.values(err.errors).map((e) => e.message);
      return res.status(400).json({ success: false, message: messages.join(" ") });
    }
    console.error("updateInfluencer error:", err);
    res.status(500).json({ success: false, message: "Failed to update influencer." });
  }
}

// ---------------------------------------------------------------------------
// DELETE /api/influencer/:id  (admin)
// Soft-delete — sets isActive: false.
// Promo code and affiliate link stop working immediately.
// Historical order attribution is preserved.
// ---------------------------------------------------------------------------
export async function deactivateInfluencer(req, res) {
  try {
    const influencer = await Influencer.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true },
    );

    if (!influencer) {
      return res.status(404).json({ success: false, message: "Influencer not found." });
    }

    res.status(200).json({
      success: true,
      message: `Influencer "${influencer.name}" has been deactivated. Their promo code and affiliate link are now inactive.`,
    });
  } catch (err) {
    console.error("deactivateInfluencer error:", err);
    res.status(500).json({ success: false, message: "Failed to deactivate influencer." });
  }
}

// ---------------------------------------------------------------------------
// POST /api/influencer/login  (public)
// Influencer self-service login — returns a JWT scoped to role "influencer".
// ---------------------------------------------------------------------------
export async function loginInfluencer(req, res) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: "Email and password are required." });
    }

    const influencer = await Influencer.findOne({ email: email.toLowerCase() }).select("+passwordHash");

    if (!influencer) {
      return res.status(401).json({ success: false, message: "Invalid email or password." });
    }

    if (!influencer.isActive) {
      return res.status(403).json({
        success: false,
        message: "Your account is currently inactive. Please contact the Prince Rainwear team.",
      });
    }

    const match = await bcrypt.compare(password, influencer.passwordHash);
    if (!match) {
      return res.status(401).json({ success: false, message: "Invalid email or password." });
    }

    const secret = process.env.JWT_SECRET;
    if (!secret) return res.status(500).json({ success: false, message: "Server misconfiguration." });

    const token = jwt.sign(
      { userId: influencer._id, email: influencer.email, role: "influencer" },
      secret,
      { expiresIn: "7d" },
    );

    // Return safe influencer object (no passwordHash)
    const safe = influencer.toJSON();

    res.status(200).json({
      success: true,
      message: "Logged in successfully.",
      token,
      influencer: safe,
    });
  } catch (err) {
    console.error("loginInfluencer error:", err);
    res.status(500).json({ success: false, message: "Login failed. Please try again." });
  }
}

// ---------------------------------------------------------------------------
// GET /api/influencer/my-stats  (influencer auth only)
// Returns the logged-in influencer's own profile + live stats + recent orders.
// Uses req.user set by the authenticate middleware.
// ---------------------------------------------------------------------------
export async function getMyStats(req, res) {
  try {
    const influencer = await Influencer.findById(req.user.userId).lean();

    if (!influencer) {
      return res.status(404).json({ success: false, message: "Account not found." });
    }

    if (!influencer.isActive) {
      return res.status(403).json({ success: false, message: "Your account is currently inactive." });
    }

    const [stats, recentOrders] = await Promise.all([
      buildStats(influencer._id, influencer.commissionPercent),
      Order.find({ influencerId: influencer._id })
        .sort({ createdAt: -1 })
        .limit(20)
        .select("orderId orderStatus paymentMethod totalAmount discountAmount attributionSource createdAt")
        .lean(),
    ]);

    // Strip sensitive fields before sending
    const { passwordHash, resetPasswordToken, resetPasswordExpiry, ...safeInfluencer } = influencer;

    res.status(200).json({
      success: true,
      influencer: safeInfluencer,
      stats,
      recentOrders,
    });
  } catch (err) {
    console.error("getMyStats error:", err);
    res.status(500).json({ success: false, message: "Failed to load your stats." });
  }
}
