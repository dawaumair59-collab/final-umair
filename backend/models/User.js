import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const addressSchema = new mongoose.Schema(
  {
    fullName: { type: String, trim: true },
    phone: { type: String, trim: true },
    addressLine1: { type: String, trim: true },
    addressLine2: { type: String, trim: true },
    city: { type: String, trim: true },
    state: { type: String, trim: true },
    pincode: { type: String, trim: true },
    isDefault: { type: Boolean, default: false },
  },
  { _id: true },
);

const userSchema = new mongoose.Schema(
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
      minlength: [6, "Password must be at least 6 characters"],
      select: false,
      // select: false ensures passwordHash is never returned in queries by default.
      // Use .select("+passwordHash") explicitly when you need it (e.g. login).
    },

    // --- Role ---
    role: {
      type: String,
      enum: {
        values: ["admin", "influencer", "customer"],
        message: "Role must be admin, influencer, or customer",
      },
      default: "customer",
    },

    // --- Contact (primarily for customers) ---
    phone: {
      type: String,
      trim: true,
      match: [/^[6-9]\d{9}$/, "Please enter a valid 10-digit Indian mobile number"],
      default: null,
    },

    // --- Saved Addresses (customers can store multiple) ---
    addresses: {
      type: [addressSchema],
      default: [],
      // Customers pick one of these at checkout.
      // The address marked isDefault: true is pre-selected.
    },

    // --- Wishlist ---
    wishlist: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Product",
        // Populated via .populate("wishlist") to get full product details
      },
    ],

    // --- Influencer-specific (ignored for other roles) ---
    influencer: {
      handle: {
        type: String,
        trim: true,
        default: null,
        // Social media handle e.g. "@rainwearqueen"
      },
      couponCode: {
        type: String,
        uppercase: true,
        trim: true,
        default: null,
        // Unique promo code tied to this influencer
      },
      commissionRate: {
        type: Number,
        default: 0,
        min: 0,
        max: 100,
        // Commission percentage on sales made via their coupon code
      },
      totalEarnings: {
        type: Number,
        default: 0,
        min: 0,
      },
    },

    // --- Account Status ---
    isVerified: {
      type: Boolean,
      default: false,
      // true after the user confirms their email
    },

    isActive: {
      type: Boolean,
      default: true,
      // false = account suspended/banned
    },

    // --- Password Reset ---
    resetPasswordToken: {
      type: String,
      default: null,
      select: false,
    },

    resetPasswordExpiry: {
      type: Date,
      default: null,
      select: false,
    },
  },
  {
    timestamps: true,
    // Adds createdAt and updatedAt automatically
  },
);

// --- Indexes ---
userSchema.index({ email: 1 }, { unique: true });
userSchema.index({ role: 1 });
userSchema.index({ "influencer.couponCode": 1 }, { sparse: true });

// --- Pre-save hook: hash password before saving ---
userSchema.pre("save", async function (next) {
  // Only hash if the passwordHash field was changed (new user or password reset)
  if (!this.isModified("passwordHash")) return next();
  const salt = await bcrypt.genSalt(12);
  this.passwordHash = await bcrypt.hash(this.passwordHash, salt);
  next();
});

// --- Instance method: verify a plain-text password against the stored hash ---
userSchema.methods.comparePassword = async function (candidate) {
  return bcrypt.compare(candidate, this.passwordHash);
};

// --- Instance method: get the user's default address ---
userSchema.methods.getDefaultAddress = function () {
  return this.addresses.find((a) => a.isDefault) ?? this.addresses[0] ?? null;
};

// --- JSON output: strip sensitive fields from API responses ---
userSchema.set("toJSON", {
  virtuals: true,
  transform(_doc, ret) {
    ret.id = ret._id;
    delete ret._id;
    delete ret.__v;
    delete ret.passwordHash;
    delete ret.resetPasswordToken;
    delete ret.resetPasswordExpiry;
    return ret;
  },
});

const User = mongoose.model("User", userSchema);

export default User;
