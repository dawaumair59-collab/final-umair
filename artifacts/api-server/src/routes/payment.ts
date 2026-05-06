import { Router } from "express";
import Razorpay from "razorpay";
import crypto from "crypto";
import Order from "../models/Order";
import { protect } from "../middlewares/auth";

const router = Router();

function getRazorpay(): Razorpay {
  const keyId = process.env["RAZORPAY_KEY_ID"];
  const keySecret = process.env["RAZORPAY_KEY_SECRET"];
  if (!keyId || !keySecret) {
    throw new Error("Razorpay credentials not configured.");
  }
  return new Razorpay({ key_id: keyId, key_secret: keySecret });
}

router.post("/create-order", protect, async (req, res) => {
  try {
    const { amount, currency = "INR", orderId } = req.body as {
      amount: number;
      currency?: string;
      orderId: string;
    };

    const order = await Order.findById(orderId);
    if (!order) {
      res.status(404).json({ message: "Order not found." });
      return;
    }
    if (String(order.userId) !== String(req.user!._id)) {
      res.status(403).json({ message: "Access denied." });
      return;
    }

    const razorpay = getRazorpay();
    const razorpayOrder = await razorpay.orders.create({
      amount: Math.round(amount * 100),
      currency,
      receipt: orderId,
    });

    await Order.findByIdAndUpdate(orderId, { razorpayOrderId: razorpayOrder.id });

    res.json({
      razorpayOrderId: razorpayOrder.id,
      amount: razorpayOrder.amount,
      currency: razorpayOrder.currency,
      keyId: process.env["RAZORPAY_KEY_ID"],
    });
  } catch (err) {
    req.log.error({ err }, "Create payment order error");
    res.status(500).json({ message: "Failed to create payment order." });
  }
});

router.post("/verify", protect, async (req, res) => {
  try {
    const { razorpayOrderId, razorpayPaymentId, razorpaySignature, orderId } = req.body as {
      razorpayOrderId: string;
      razorpayPaymentId: string;
      razorpaySignature: string;
      orderId: string;
    };

    const keySecret = process.env["RAZORPAY_KEY_SECRET"];
    if (!keySecret) {
      res.status(500).json({ message: "Razorpay not configured." });
      return;
    }

    const body = razorpayOrderId + "|" + razorpayPaymentId;
    const expectedSignature = crypto
      .createHmac("sha256", keySecret)
      .update(body)
      .digest("hex");

    if (expectedSignature !== razorpaySignature) {
      await Order.findByIdAndUpdate(orderId, { paymentStatus: "failed" });
      res.status(400).json({ message: "Payment verification failed." });
      return;
    }

    await Order.findByIdAndUpdate(orderId, {
      paymentStatus: "paid",
      orderStatus: "confirmed",
      razorpayPaymentId,
    });

    res.json({ message: "Payment verified successfully." });
  } catch (err) {
    req.log.error({ err }, "Verify payment error");
    res.status(500).json({ message: "Payment verification failed." });
  }
});

export default router;
