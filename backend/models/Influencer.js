import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const influencerSchema = new mongoose.Schema(
  {
    // --- Identity ---
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      maxlength: [100, "Name cannot exceed 100 characters"],
    },

    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Please enter a valid email address"],
    },

    // --- Password ---
    passwordHash: {
      type: String,
      required: [true, "Password is required"],
      select: false,
      // select: false — never returned in API responses.
      // Use .select("+passwordHash") explicitly when verifying login.
    },

    // --- Promo Code ---
    promoCode: {
      type: String,
      required: [true, "Promo code is required"],
      unique: true,
      uppercase: true,
      trim: true,
      match: [
        /^[A-Z0-9]{3,20}$/,
        "Promo code must be 3–20 uppercase letters or digits (e.g. RAHUL10)",
      ],
      // Customers enter this at checkout to get a discount.
      // e.g. "RAHUL10", "PRIYA20"
    },

    // --- Discount given to the customer at checkout ---
    discountPercent: {
      type: Number,
      required: [true, "Discount percent is required"],
      min: [1, "Discount must be at least 1%"],
      max: [90, "Discount cannot exceed 90%"],
      // e.g. 10 → customer gets 10% off when they use this influencer's promo code
    },

    // --- Affiliate Link Slug ---
    affiliateSlug: {
      type: String,
      required: [true, "Affiliate slug is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^[a-z0-9-]{2,50}$/,
        "Affiliate slug must be 2–50 lowercase letters, digits, or hyphens",
      ],
      // Used in shareable affiliate URLs: https://princerainwear.com?ref=rahul
      // When a visitor lands via this link, a cookie is set to attribute future orders.
    },

    // --- Cookie Window ---
    cookieDurationDays: {
      type: Number,
      default: 30,
      min: [1, "Cookie duration must be at least 1 day"],
      max: [365, "Cookie duration cannot exceed 365 days"],
      // How many days the affiliate cookie stays alive in the visitor's browser.
      // If the visitor places an order within this window, the influencer gets credit.
    },

    // --- Commission earned by the influencer on attributed orders ---
    commissionPercent: {
      type: Number,
      required: [true, "Commission percent is required"],
      min: [0, "Commission cannot be negative"],
      max: [50, "Commission cannot exceed 50%"],
      // e.g. 5 → influencer earns 5% of the order's totalAmount as commission.
      // Actual amounts are calculated live from the Orders collection — not stored here.
    },

    // --- Status ---
    isActive: {
      type: Boolean,
      default: true,
      // false → promo code and affiliate link stop working immediately.
      // Use this to pause or deactivate an influencer without deleting their record.
    },

    // --- Optional Notes ---
    notes: {
      type: String,
      trim: true,
      default: null,
      // Internal admin-only notes e.g. contract terms, platform (Instagram/YouTube), etc.
    },
  },
  {
    timestamps: true,
    // Adds createdAt and updatedAt automatically.
    // Stats (total orders, revenue, commission earned) are intentionally NOT stored here.
    // Query the Orders collection filtered by influencerId or promoCodeUsed instead.
  },
);

// --- Indexes ---
influencerSchema.index({ email: 1 }, { unique: true });
influencerSchema.index({ promoCode: 1 }, { unique: true });
influencerSchema.index({ affiliateSlug: 1 }, { unique: true });
influencerSchema.index({ isActive: 1 });

// --- Pre-save hook: hash password before storing ---
influencerSchema.pre("save", async function (next) {
  if (!this.isModified("passwordHash")) return next();
  const salt = await bcrypt.genSalt(12);
  this.passwordHash = await bcrypt.hash(this.passwordHash, salt);
  next();
});

// --- Instance method: verify login password ---
influencerSchema.methods.comparePassword = async function (candidate) {
  return bcrypt.compare(candidate, this.passwordHash);
};

// --- JSON output: strip sensitive fields ---
influencerSchema.set("toJSON", {
  virtuals: true,
  transform(_doc, ret) {
    ret.id = ret._id;
    delete ret._id;
    delete ret.__v;
    delete ret.passwordHash;
    return ret;
  },
});

const Influencer = mongoose.model("Influencer", influencerSchema);

export default Influencer;
