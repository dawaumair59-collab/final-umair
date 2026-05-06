import crypto from "crypto";
import Razorpay from "razorpay";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import Influencer from "../models/Influencer.js";
import User from "../models/User.js";
import { sendOrderConfirmationEmail } from "../utils/sendEmail.js";

function getRazorpay() {
  const keyId     = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) throw new Error("Razorpay credentials not configured.");
  return new Razorpay({ key_id: keyId, key_secret: keySecret });
}

const FREE_SHIPPING_THRESHOLD = 999;
const SHIPPING_CHARGE         = 99;

// ---------------------------------------------------------------------------
// POST /api/orders/validate-promo
// Public (authentication optional) — validates a promo code before checkout.
// The frontend calls this when the user clicks "Apply" on the promo input.
// ---------------------------------------------------------------------------
export async function validatePromo(req, res) {
  try {
    const { promoCode, cartTotal } = req.body;

    if (!promoCode || typeof promoCode !== "string") {
      return res.status(400).json({ valid: false, message: "Promo code is required." });
    }

    if (cartTotal === undefined || isNaN(Number(cartTotal)) || Number(cartTotal) < 0) {
      return res.status(400).json({ valid: false, message: "A valid cart total is required." });
    }

    const total = Number(cartTotal);

    // Look up the influencer by promo code (case-insensitive — normalise to uppercase)
    const influencer = await Influencer.findOne({
      promoCode: promoCode.trim().toUpperCase(),
    });

    if (!influencer) {
      return res.status(200).json({ valid: false, message: "Invalid promo code." });
    }

    if (!influencer.isActive) {
      return res.status(200).json({
        valid: false,
        message: "This promo code is no longer active.",
      });
    }

    const discountPercent = influencer.discountPercent;
    const discountAmount  = Math.round(total * (discountPercent / 100));
    const afterDiscount   = total - discountAmount;
    const shippingCharge  = afterDiscount >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_CHARGE;
    const finalTotal      = afterDiscount + shippingCharge;

    return res.status(200).json({
      valid:           true,
      promoCode:       influencer.promoCode,
      discountPercent,
      discountAmount,
      afterDiscount,
      shippingCharge,
      finalTotal,
      influencerId:    influencer._id,
      influencerName:  influencer.name,
    });
  } catch (err) {
    console.error("validatePromo error:", err);
    res.status(500).json({ valid: false, message: "Could not validate promo code." });
  }
}

// ---------------------------------------------------------------------------
// POST /api/orders
// Protected (customer) — place a new order.
// ---------------------------------------------------------------------------
export async function createOrder(req, res) {
  try {
    const {
      items,
      shippingAddress,
      paymentMethod,
      promoCode,
      affiliateSlug,
    } = req.body;

    if (!items?.length) {
      return res.status(400).json({ success: false, message: "Order must contain at least one item." });
    }
    if (!shippingAddress) {
      return res.status(400).json({ success: false, message: "Shipping address is required." });
    }
    if (!["razorpay", "cod"].includes(paymentMethod)) {
      return res.status(400).json({ success: false, message: "Payment method must be razorpay or cod." });
    }

    // --- Resolve products and build item snapshots ---
    const productIds = items.map((i) => i.productId);
    const products   = await Product.find({ _id: { $in: productIds }, isActive: true });

    const orderItems = [];
    for (const item of items) {
      const product = products.find((p) => String(p._id) === String(item.productId));
      if (!product) {
        return res.status(400).json({
          success: false,
          message: `Product not found or unavailable: ${item.productId}`,
        });
      }
      if (product.stock < item.quantity) {
        return res.status(400).json({
          success: false,
          message: `Insufficient stock for "${product.name}". Only ${product.stock} left.`,
        });
      }
      orderItems.push({
        product:       product._id,
        name:          product.name,
        image:         product.images?.[0] ?? null,
        size:          item.size ?? null,
        quantity:      item.quantity,
        unitPrice:     product.discountPrice ?? product.price,
      });
    }

    // --- Pricing ---
    const subtotal = orderItems.reduce((s, i) => s + i.unitPrice * i.quantity, 0);

    // --- Promo / affiliate attribution ---
    let discountAmount    = 0;
    let influencerId      = null;
    let attributionSource = null;
    let promoCodeUsed     = null;
    let affiliateSlugUsed = null;

    if (promoCode) {
      const influencer = await Influencer.findOne({
        promoCode: promoCode.trim().toUpperCase(),
        isActive: true,
      });
      if (influencer) {
        discountAmount    = Math.round(subtotal * (influencer.discountPercent / 100));
        influencerId      = influencer._id;
        attributionSource = "promo_code";
        promoCodeUsed     = influencer.promoCode;
      }
    } else if (affiliateSlug) {
      const influencer = await Influencer.findOne({
        affiliateSlug: affiliateSlug.trim().toLowerCase(),
        isActive: true,
      });
      if (influencer) {
        influencerId      = influencer._id;
        attributionSource = "affiliate_link";
        affiliateSlugUsed = influencer.affiliateSlug;
      }
    }

    const afterDiscount  = subtotal - discountAmount;
    const shippingCharge = afterDiscount >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_CHARGE;
    const totalAmount    = afterDiscount + shippingCharge;

    // --- Create order ---
    const order = await Order.create({
      customer:      req.user.userId,
      items:         orderItems,
      shippingAddress,
      paymentMethod,
      paymentStatus: paymentMethod === "cod" ? "pending" : "pending",
      subtotal,
      discountAmount,
      shippingCharge,
      totalAmount,
      influencerId,
      attributionSource,
      promoCodeUsed,
      affiliateSlugUsed,
    });

    // --- Deduct stock ---
    await Promise.all(
      items.map((item) =>
        Product.findByIdAndUpdate(item.productId, { $inc: { stock: -item.quantity } }),
      ),
    );

    res.status(201).json({ success: true, message: "Order placed successfully.", order });
  } catch (err) {
    console.error("createOrder error:", err);
    res.status(500).json({ success: false, message: "Failed to place order. Please try again." });
  }
}

// ---------------------------------------------------------------------------
// GET /api/orders/my
// Protected (customer) — paginated order history for the logged-in user.
// ---------------------------------------------------------------------------
export async function getMyOrders(req, res) {
  try {
    const page  = Math.max(1, parseInt(req.query.page  ?? "1", 10));
    const limit = Math.min(20, Math.max(1, parseInt(req.query.limit ?? "10", 10)));
    const skip  = (page - 1) * limit;

    const [orders, total] = await Promise.all([
      Order.find({ customer: req.user.userId })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Order.countDocuments({ customer: req.user.userId }),
    ]);

    res.status(200).json({
      success: true,
      total,
      page,
      pages: Math.ceil(total / limit),
      orders,
    });
  } catch (err) {
    console.error("getMyOrders error:", err);
    res.status(500).json({ success: false, message: "Failed to fetch orders." });
  }
}

// ---------------------------------------------------------------------------
// GET /api/orders/:id
// Protected — customer can view their own order; admin can view any order.
// ---------------------------------------------------------------------------
export async function getOrderById(req, res) {
  try {
    const order = await Order.findById(req.params.id).populate(
      "items.product",
      "name slug images",
    );

    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found." });
    }

    const isOwner = String(order.customer) === String(req.user.userId);
    const isAdmin = req.user.role === "admin";

    if (!isOwner && !isAdmin) {
      return res.status(403).json({ success: false, message: "Access denied." });
    }

    res.status(200).json({ success: true, order });
  } catch (err) {
    console.error("getOrderById error:", err);
    res.status(500).json({ success: false, message: "Failed to fetch order." });
  }
}

// ---------------------------------------------------------------------------
// GET /api/orders  (admin only)
// ---------------------------------------------------------------------------
export async function getAllOrders(req, res) {
  try {
    const { status, page = "1", limit = "20" } = req.query;
    const filter  = status ? { orderStatus: status } : {};
    const pageNum = Math.max(1, parseInt(page, 10));
    const lim     = Math.min(50, Math.max(1, parseInt(limit, 10)));
    const skip    = (pageNum - 1) * lim;

    const [orders, total] = await Promise.all([
      Order.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(lim)
        .populate("customer", "name email phone"),
      Order.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      total,
      page: pageNum,
      pages: Math.ceil(total / lim),
      orders,
    });
  } catch (err) {
    console.error("getAllOrders error:", err);
    res.status(500).json({ success: false, message: "Failed to fetch orders." });
  }
}

// ---------------------------------------------------------------------------
// PUT /api/orders/:id/status  (admin only)
// ---------------------------------------------------------------------------
export async function updateOrderStatus(req, res) {
  try {
    const { orderStatus, note } = req.body;
    const validStatuses = ["placed", "confirmed", "shipped", "delivered", "cancelled"];

    if (!validStatuses.includes(orderStatus)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Must be one of: ${validStatuses.join(", ")}`,
      });
    }

    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found." });
    }

    // Prevent updating a delivered or cancelled order
    if (["delivered", "cancelled"].includes(order.orderStatus)) {
      return res.status(400).json({
        success: false,
        message: `Cannot update a ${order.orderStatus} order.`,
      });
    }

    order.orderStatus = orderStatus;
    if (note) {
      // The pre-save hook will append to statusHistory automatically
      order.statusHistory[order.statusHistory.length - 1].note = note;
    }
    if (orderStatus === "cancelled" && req.body.cancellationReason) {
      order.cancellationReason = req.body.cancellationReason;
    }

    await order.save();

    res.status(200).json({ success: true, message: "Order status updated.", order });
  } catch (err) {
    console.error("updateOrderStatus error:", err);
    res.status(500).json({ success: false, message: "Failed to update order status." });
  }
}

// ---------------------------------------------------------------------------
// POST /api/orders/create-razorpay-order
// Protected (customer) — creates a Razorpay order for the given amount.
// Call this just before showing the Razorpay payment modal on the frontend.
// ---------------------------------------------------------------------------
export async function createRazorpayOrder(req, res) {
  try {
    const { amount, currency = "INR", receipt } = req.body;

    if (!amount || isNaN(Number(amount)) || Number(amount) <= 0) {
      return res.status(400).json({ success: false, message: "A valid amount is required." });
    }

    const razorpay      = getRazorpay();
    const razorpayOrder = await razorpay.orders.create({
      amount:   Math.round(Number(amount) * 100), // Razorpay expects paise
      currency,
      receipt:  receipt ?? `rcpt_${Date.now()}`,
    });

    res.status(200).json({
      success:        true,
      razorpayOrderId: razorpayOrder.id,
      amount:          razorpayOrder.amount,        // in paise
      currency:        razorpayOrder.currency,
      keyId:           process.env.RAZORPAY_KEY_ID, // frontend needs this for the modal
    });
  } catch (err) {
    console.error("createRazorpayOrder error:", err);
    res.status(500).json({ success: false, message: "Failed to create Razorpay order." });
  }
}

// ---------------------------------------------------------------------------
// POST /api/orders/place
// Protected (customer) — unified order placement for both Razorpay and COD.
//
// For Razorpay: verifies the payment signature before saving the order.
// For COD: saves the order directly with paymentStatus "pending".
// After saving: deducts stock, sends confirmation email.
// ---------------------------------------------------------------------------
export async function placeOrder(req, res) {
  try {
    const {
      items,
      shippingAddress,
      paymentMethod,
      // Razorpay fields (required when paymentMethod === "razorpay")
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
      // Attribution
      promoCode,
      affiliateSlug,
    } = req.body;

    // --- Basic validation ---
    if (!items?.length)      return res.status(400).json({ success: false, message: "Order must contain at least one item." });
    if (!shippingAddress)    return res.status(400).json({ success: false, message: "Shipping address is required." });
    if (!["razorpay", "cod"].includes(paymentMethod)) {
      return res.status(400).json({ success: false, message: "Payment method must be razorpay or cod." });
    }

    // --- Verify Razorpay signature BEFORE touching the DB ---
    let paymentStatus = "pending";
    if (paymentMethod === "razorpay") {
      if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
        return res.status(400).json({
          success: false,
          message: "razorpayOrderId, razorpayPaymentId, and razorpaySignature are required for Razorpay payments.",
        });
      }

      const keySecret = process.env.RAZORPAY_KEY_SECRET;
      if (!keySecret) return res.status(500).json({ success: false, message: "Razorpay not configured." });

      const expectedSig = crypto
        .createHmac("sha256", keySecret)
        .update(`${razorpayOrderId}|${razorpayPaymentId}`)
        .digest("hex");

      if (expectedSig !== razorpaySignature) {
        return res.status(400).json({
          success: false,
          message: "Payment verification failed. Signature mismatch — do not place order.",
        });
      }
      paymentStatus = "paid";
    }

    // --- Resolve products + build snapshots ---
    const productIds = items.map((i) => i.productId);
    const products   = await Product.find({ _id: { $in: productIds }, isActive: true });

    const orderItems = [];
    for (const item of items) {
      const product = products.find((p) => String(p._id) === String(item.productId));
      if (!product) {
        return res.status(400).json({ success: false, message: `Product not found: ${item.productId}` });
      }
      if (product.stock < item.quantity) {
        return res.status(400).json({
          success: false,
          message: `Insufficient stock for "${product.name}". Only ${product.stock} left.`,
        });
      }
      orderItems.push({
        product:   product._id,
        name:      product.name,
        image:     product.images?.[0] ?? null,
        size:      item.size ?? null,
        quantity:  item.quantity,
        unitPrice: product.discountPrice ?? product.price,
      });
    }

    // --- Pricing ---
    const subtotal = orderItems.reduce((s, i) => s + i.unitPrice * i.quantity, 0);

    // --- Attribution ---
    let discountAmount    = 0;
    let influencerId      = null;
    let attributionSource = null;
    let promoCodeUsed     = null;
    let affiliateSlugUsed = null;

    if (promoCode) {
      const influencer = await Influencer.findOne({ promoCode: promoCode.trim().toUpperCase(), isActive: true });
      if (influencer) {
        discountAmount    = Math.round(subtotal * (influencer.discountPercent / 100));
        influencerId      = influencer._id;
        attributionSource = "promo_code";
        promoCodeUsed     = influencer.promoCode;
      }
    } else if (affiliateSlug) {
      const influencer = await Influencer.findOne({ affiliateSlug: affiliateSlug.trim().toLowerCase(), isActive: true });
      if (influencer) {
        influencerId      = influencer._id;
        attributionSource = "affiliate_link";
        affiliateSlugUsed = influencer.affiliateSlug;
      }
    }

    const afterDiscount  = subtotal - discountAmount;
    const shippingCharge = afterDiscount >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_CHARGE;
    const totalAmount    = afterDiscount + shippingCharge;

    // --- Save order ---
    const order = await Order.create({
      customer:         req.user.userId,
      items:            orderItems,
      shippingAddress,
      paymentMethod,
      paymentStatus,
      razorpayOrderId:  razorpayOrderId   ?? null,
      razorpayPaymentId: razorpayPaymentId ?? null,
      subtotal,
      discountAmount,
      shippingCharge,
      totalAmount,
      influencerId,
      attributionSource,
      promoCodeUsed,
      affiliateSlugUsed,
    });

    // --- Deduct stock ---
    await Promise.all(
      items.map((item) =>
        Product.findByIdAndUpdate(item.productId, { $inc: { stock: -item.quantity } }),
      ),
    );

    // --- Send confirmation email (fire-and-forget — don't block response) ---
    User.findById(req.user.userId, "email name")
      .then((user) => {
        if (user?.email) {
          sendOrderConfirmationEmail(order, user.email).catch((err) =>
            console.error("Confirmation email failed:", err.message),
          );
        }
      })
      .catch(() => {});

    res.status(201).json({
      success: true,
      message: paymentMethod === "cod"
        ? "Order placed successfully. Pay on delivery."
        : "Payment verified. Order confirmed.",
      orderId: order.orderId,
      order,
    });
  } catch (err) {
    console.error("placeOrder error:", err);
    res.status(500).json({ success: false, message: "Failed to place order. Please try again." });
  }
}

// ---------------------------------------------------------------------------
// GET /api/orders/track
// Public — track an order by orderId OR phone number. No auth required.
// Query: ?orderId=PRW-2024-0001  OR  ?phone=9876543210
// Returns status, items, and shipping info (no sensitive payment details).
// ---------------------------------------------------------------------------
export async function trackOrder(req, res) {
  try {
    const { orderId, phone } = req.query;

    if (!orderId && !phone) {
      return res.status(400).json({
        success: false,
        message: "Provide either orderId (e.g. PRW-2024-0001) or phone number to track your order.",
      });
    }

    let orders = [];

    if (orderId) {
      const order = await Order.findOne({ orderId: orderId.trim().toUpperCase() })
        .select("orderId orderStatus paymentMethod shippingAddress items statusHistory createdAt totalAmount shippingCharge discountAmount")
        .lean();
      if (order) orders = [order];
    } else {
      // Phone lookup — return the 5 most recent orders for that number
      orders = await Order.find({ "shippingAddress.phone": phone.trim() })
        .sort({ createdAt: -1 })
        .limit(5)
        .select("orderId orderStatus paymentMethod shippingAddress items statusHistory createdAt totalAmount shippingCharge discountAmount")
        .lean();
    }

    if (!orders.length) {
      return res.status(404).json({
        success: false,
        message: orderId
          ? `No order found with ID "${orderId}". Please check and try again.`
          : "No orders found for this phone number.",
      });
    }

    // Strip addressLine details — return only city/state for privacy
    const safeOrders = orders.map(({ shippingAddress, ...rest }) => ({
      ...rest,
      shippingTo: {
        fullName: shippingAddress.fullName,
        city:     shippingAddress.city,
        state:    shippingAddress.state,
        pincode:  shippingAddress.pincode,
      },
    }));

    res.status(200).json({ success: true, orders: safeOrders });
  } catch (err) {
    console.error("trackOrder error:", err);
    res.status(500).json({ success: false, message: "Failed to track order." });
  }
}
