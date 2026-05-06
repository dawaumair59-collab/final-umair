import { Router } from "express";
import Razorpay from "razorpay";
import crypto from "crypto";
import Order from "../models/Order";
import Product from "../models/Product";
import { protect, adminOnly } from "../middlewares/auth";

const router = Router();

const SHIPPING_THRESHOLD = 999;
const SHIPPING_CHARGE    = 99;

function getRazorpay(): Razorpay {
  const keyId     = process.env["RAZORPAY_KEY_ID"];
  const keySecret = process.env["RAZORPAY_KEY_SECRET"];
  if (!keyId || !keySecret) throw new Error("Razorpay credentials not configured.");
  return new Razorpay({ key_id: keyId, key_secret: keySecret });
}

async function buildOrderItems(
  items: Array<{ productId: string; name?: string; price?: number; quantity: number; size?: string; image?: string }>,
) {
  const productIds = items.map((i) => i.productId);
  const products   = await Product.find({ _id: { $in: productIds } });

  return items.map((item) => {
    const product = products.find((p) => String(p._id) === item.productId);
    if (product) {
      return {
        productId: item.productId,
        name:      product.name,
        image:     item.image ?? product.images?.[0],
        price:     product.discountPrice ?? product.price,
        quantity:  item.quantity,
        size:      item.size,
      };
    }
    if (item.name && item.price) {
      return {
        productId: item.productId,
        name:      item.name,
        image:     item.image,
        price:     item.price,
        quantity:  item.quantity,
        size:      item.size,
      };
    }
    throw new Error(`Product ${item.productId} not found`);
  });
}

router.get("/", protect, async (req, res) => {
  try {
    const { limit } = req.query as { limit?: string };
    const limitNum  = Math.min(parseInt(limit ?? "50") || 50, 500);

    if (req.user!.role === "admin") {
      const orders = await Order.find().sort({ createdAt: -1 }).limit(limitNum);
      res.json(orders);
      return;
    }

    const orders = await Order.find({ userId: req.user!._id }).sort({ createdAt: -1 }).limit(limitNum);
    res.json(orders);
  } catch (err) {
    req.log.error({ err }, "List orders error");
    res.status(500).json({ message: "Failed to fetch orders." });
  }
});

router.post("/place", async (req, res) => {
  try {
    const {
      items, shippingAddress, paymentMethod = "cod",
      promoCode, affiliateCode,
      subtotal: clientSubtotal, discountAmount = 0, shippingCharge: clientShipping, totalAmount: clientTotal,
    } = req.body as {
      items: Array<{ productId: string; name?: string; price?: number; quantity: number; size?: string; image?: string }>;
      shippingAddress: { name: string; phone: string; address?: string; city: string; state: string; pincode: string };
      paymentMethod?: string;
      promoCode?: string;
      affiliateCode?: string;
      subtotal?: number;
      discountAmount?: number;
      shippingCharge?: number;
      totalAmount?: number;
    };

    if (!items?.length) {
      res.status(400).json({ success: false, message: "Order must contain at least one item." });
      return;
    }

    const orderItems = await buildOrderItems(items);
    const subtotal = clientSubtotal ?? orderItems.reduce((s, i) => s + i.price * i.quantity, 0);
    const shipping  = clientShipping ?? (subtotal >= SHIPPING_THRESHOLD ? 0 : SHIPPING_CHARGE);
    const total     = clientTotal    ?? (subtotal - discountAmount + shipping);

    const order = await Order.create({
      customerName:   shippingAddress.name,
      customerPhone:  shippingAddress.phone,
      items:          orderItems,
      shippingAddress,
      paymentMethod:  "cod",
      paymentStatus:  "pending",
      orderStatus:    "placed",
      subtotal,
      shippingCharge: shipping,
      discountAmount,
      total,
      promoCode,
      affiliateCode,
    });

    res.status(201).json({ success: true, orderId: order.orderId, _id: order._id });
  } catch (err) {
    req.log.error({ err }, "Place order error");
    const msg = err instanceof Error ? err.message : "Failed to place order.";
    res.status(400).json({ success: false, message: msg });
  }
});

router.post("/create-razorpay-order", async (req, res) => {
  try {
    const { amount } = req.body as { amount: number };
    if (!amount || amount <= 0) {
      res.status(400).json({ success: false, message: "Valid amount is required." });
      return;
    }

    const razorpay      = getRazorpay();
    const razorpayOrder = await razorpay.orders.create({
      amount:   Math.round(amount * 100),
      currency: "INR",
    });

    res.json({
      success:         true,
      razorpayOrderId: razorpayOrder.id,
      amount:          razorpayOrder.amount,
      currency:        razorpayOrder.currency,
      keyId:           process.env["RAZORPAY_KEY_ID"],
    });
  } catch (err) {
    req.log.error({ err }, "Create Razorpay order error");
    const msg = err instanceof Error ? err.message : "Failed to create payment order.";
    res.status(500).json({ success: false, message: msg });
  }
});

router.post("/verify-payment", async (req, res) => {
  try {
    const {
      items, shippingAddress,
      razorpayOrderId, razorpayPaymentId, razorpaySignature,
      promoCode, affiliateCode,
      subtotal: clientSubtotal, discountAmount = 0, shippingCharge: clientShipping, totalAmount: clientTotal,
    } = req.body as {
      items: Array<{ productId: string; name?: string; price?: number; quantity: number; size?: string; image?: string }>;
      shippingAddress: { name: string; phone: string; address?: string; city: string; state: string; pincode: string };
      razorpayOrderId: string;
      razorpayPaymentId: string;
      razorpaySignature: string;
      promoCode?: string;
      affiliateCode?: string;
      subtotal?: number;
      discountAmount?: number;
      shippingCharge?: number;
      totalAmount?: number;
    };

    const keySecret = process.env["RAZORPAY_KEY_SECRET"];
    if (!keySecret) {
      res.status(500).json({ success: false, message: "Razorpay not configured." });
      return;
    }

    const expectedSignature = crypto
      .createHmac("sha256", keySecret)
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest("hex");

    if (expectedSignature !== razorpaySignature) {
      res.status(400).json({ success: false, message: "Payment verification failed. Invalid signature." });
      return;
    }

    const orderItems = await buildOrderItems(items);
    const subtotal = clientSubtotal ?? orderItems.reduce((s, i) => s + i.price * i.quantity, 0);
    const shipping  = clientShipping ?? (subtotal >= SHIPPING_THRESHOLD ? 0 : SHIPPING_CHARGE);
    const total     = clientTotal    ?? (subtotal - discountAmount + shipping);

    const order = await Order.create({
      customerName:      shippingAddress.name,
      customerPhone:     shippingAddress.phone,
      items:             orderItems,
      shippingAddress,
      paymentMethod:     "razorpay",
      paymentStatus:     "paid",
      orderStatus:       "confirmed",
      subtotal,
      shippingCharge:    shipping,
      discountAmount,
      total,
      promoCode,
      affiliateCode,
      razorpayOrderId,
      razorpayPaymentId,
    });

    res.json({ success: true, orderId: order.orderId, _id: order._id });
  } catch (err) {
    req.log.error({ err }, "Verify payment error");
    const msg = err instanceof Error ? err.message : "Payment verification failed.";
    res.status(400).json({ success: false, message: msg });
  }
});

router.get("/:id", protect, async (req, res) => {
  try {
    const order = await Order.findOne({
      $or: [
        { _id: req.params["id"] },
        { orderId: req.params["id"] },
      ],
    });
    if (!order) {
      res.status(404).json({ message: "Order not found." });
      return;
    }
    const isOwner = order.userId && String(order.userId) === String(req.user!._id);
    const isAdmin = req.user!.role === "admin";
    if (!isOwner && !isAdmin) {
      res.status(403).json({ message: "Access denied." });
      return;
    }
    res.json(order);
  } catch (err) {
    req.log.error({ err }, "Get order error");
    res.status(500).json({ message: "Failed to fetch order." });
  }
});

router.put("/:id/status", protect, adminOnly, async (req, res) => {
  try {
    const { status, orderStatus } = req.body as { status?: string; orderStatus?: string };
    const newStatus = (status ?? orderStatus ?? "").toLowerCase();
    if (!newStatus) {
      res.status(400).json({ message: "Status is required." });
      return;
    }
    const order = await Order.findByIdAndUpdate(
      req.params["id"],
      { orderStatus: newStatus },
      { new: true, runValidators: true },
    );
    if (!order) {
      res.status(404).json({ message: "Order not found." });
      return;
    }
    res.json(order);
  } catch (err) {
    req.log.error({ err }, "Update order status error");
    res.status(500).json({ message: "Failed to update order status." });
  }
});

export default router;
