import mongoose from "mongoose";

// --- Sub-schema: individual line item ---
const orderItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
      // Reference kept so you can populate product details if still needed
    },

    // Snapshot fields — stored at order time so the record stays accurate
    // even if the product's price or name changes later
    name: { type: String, required: true },
    image: { type: String, default: null },   // primary product image URL
    size: { type: String, default: null },    // e.g. "M", "XL", "Free Size"
    quantity: { type: Number, required: true, min: [1, "Quantity must be at least 1"] },
    unitPrice: { type: Number, required: true, min: 0 },
    // unitPrice × quantity = line total (computed via virtual below)
  },
  { _id: true },
);

orderItemSchema.virtual("lineTotal").get(function () {
  return this.unitPrice * this.quantity;
});

// --- Sub-schema: shipping address snapshot ---
// Copied from the user's address at checkout — not linked live so it never
// changes if the user later edits their address book
const shippingAddressSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    addressLine1: { type: String, required: true, trim: true },
    addressLine2: { type: String, trim: true, default: null },
    city: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true },
    pincode: { type: String, required: true, trim: true },
  },
  { _id: false },
);

// --- Counter helper for auto-generating PRW-YYYY-NNN order IDs ---
// Uses a separate "Counter" collection to keep the sequence atomic
const counterSchema = new mongoose.Schema({
  _id: { type: String },          // key e.g. "order_2024"
  seq: { type: Number, default: 0 },
});
const Counter = mongoose.models["Counter"] ?? mongoose.model("Counter", counterSchema);

async function generateOrderId() {
  const year = new Date().getFullYear();
  const key = `order_${year}`;
  const counter = await Counter.findByIdAndUpdate(
    key,
    { $inc: { seq: 1 } },
    { new: true, upsert: true },
  );
  const padded = String(counter.seq).padStart(4, "0"); // PRW-2024-0001
  return `PRW-${year}-${padded}`;
}

// --- Main Order schema ---
const orderSchema = new mongoose.Schema(
  {
    // --- Order ID ---
    orderId: {
      type: String,
      unique: true,
      // e.g. "PRW-2024-0001" — auto-generated in pre-save hook below
    },

    // --- Customer ---
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Customer reference is required"],
    },

    // --- Line Items ---
    items: {
      type: [orderItemSchema],
      validate: {
        validator: (arr) => arr.length > 0,
        message: "Order must contain at least one item",
      },
    },

    // --- Delivery Address ---
    shippingAddress: {
      type: shippingAddressSchema,
      required: [true, "Shipping address is required"],
    },

    // --- Payment ---
    paymentMethod: {
      type: String,
      enum: {
        values: ["razorpay", "cod"],
        message: "Payment method must be razorpay or cod",
      },
      required: [true, "Payment method is required"],
    },

    paymentStatus: {
      type: String,
      enum: {
        values: ["pending", "paid", "failed"],
        message: "Invalid payment status",
      },
      default: "pending",
    },

    // Razorpay-specific IDs (null for COD orders)
    razorpayOrderId: { type: String, default: null },
    razorpayPaymentId: { type: String, default: null },

    // --- Order Lifecycle ---
    orderStatus: {
      type: String,
      enum: {
        values: ["placed", "confirmed", "shipped", "delivered", "cancelled"],
        message: "Invalid order status",
      },
      default: "placed",
    },

    // Timeline log — a new entry is pushed every time orderStatus changes
    statusHistory: [
      {
        status: { type: String },
        changedAt: { type: Date, default: Date.now },
        note: { type: String, default: null }, // optional admin note
        _id: false,
      },
    ],

    // --- Pricing ---
    subtotal: {
      type: Number,
      required: true,
      min: 0,
      // Sum of (unitPrice × quantity) for all items before any discount
    },

    discountAmount: {
      type: Number,
      default: 0,
      min: 0,
      // Amount deducted via promo code or affiliate discount
    },

    shippingCharge: {
      type: Number,
      default: 0,
      min: 0,
      // 0 if order qualifies for free shipping
    },

    totalAmount: {
      type: Number,
      required: true,
      min: 0,
      // subtotal - discountAmount + shippingCharge
    },

    // --- Influencer / Affiliate Attribution ---
    influencerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",     // influencer is also a User (role: "influencer")
      default: null,
    },

    attributionSource: {
      type: String,
      enum: {
        values: ["promo_code", "affiliate_link", null],
        message: "attributionSource must be promo_code, affiliate_link, or null",
      },
      default: null,
      // Tracks how the influencer was credited
    },

    promoCodeUsed: {
      type: String,
      uppercase: true,
      trim: true,
      default: null,
      // The actual code typed at checkout e.g. "RAINQUEEN20"
    },

    affiliateSlugUsed: {
      type: String,
      lowercase: true,
      trim: true,
      default: null,
      // URL slug used for affiliate link tracking e.g. "rainqueen"
    },

    // --- Cancellation ---
    cancellationReason: {
      type: String,
      default: null,
      // Populated when orderStatus is set to "cancelled"
    },
  },
  {
    timestamps: true,
    // Adds createdAt and updatedAt automatically
  },
);

// --- Indexes ---
orderSchema.index({ orderId: 1 }, { unique: true });
orderSchema.index({ customer: 1, createdAt: -1 });
orderSchema.index({ orderStatus: 1 });
orderSchema.index({ paymentStatus: 1 });
orderSchema.index({ influencerId: 1 }, { sparse: true });
orderSchema.index({ promoCodeUsed: 1 }, { sparse: true });
orderSchema.index({ createdAt: -1 });

// --- Pre-save hook: auto-generate orderId on first save ---
orderSchema.pre("save", async function (next) {
  if (!this.orderId) {
    this.orderId = await generateOrderId();
  }

  // Push an entry to statusHistory whenever orderStatus changes
  if (this.isModified("orderStatus")) {
    this.statusHistory.push({ status: this.orderStatus, changedAt: new Date() });
  }

  next();
});

// --- Virtual: isPaid ---
orderSchema.virtual("isPaid").get(function () {
  return this.paymentStatus === "paid";
});

// --- Virtual: isDelivered ---
orderSchema.virtual("isDelivered").get(function () {
  return this.orderStatus === "delivered";
});

// --- JSON output ---
orderSchema.set("toJSON", {
  virtuals: true,
  transform(_doc, ret) {
    ret.id = ret._id;
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

orderSchema.set("toObject", { virtuals: true });

const Order = mongoose.model("Order", orderSchema);

export default Order;
