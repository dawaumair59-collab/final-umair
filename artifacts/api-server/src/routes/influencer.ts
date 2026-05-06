import { Router } from "express";
import jwt from "jsonwebtoken";
import Influencer from "../models/Influencer";
import Order from "../models/Order";

const router = Router();

function signToken(id: string, role = "influencer"): string {
  const secret = process.env["JWT_SECRET"]!;
  return jwt.sign({ id, role }, secret, { expiresIn: "7d" });
}

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body as { email: string; password: string };

    if (!email || !password) {
      res.status(400).json({ success: false, message: "Email and password are required." });
      return;
    }

    const inf = await Influencer.findOne({ email });
    if (!inf || !inf.isActive) {
      res.status(401).json({ success: false, message: "Invalid email or password." });
      return;
    }

    const match = await inf.comparePassword(password);
    if (!match) {
      res.status(401).json({ success: false, message: "Invalid email or password." });
      return;
    }

    const token = signToken(String(inf._id));

    res.json({
      success: true,
      token,
      influencer: {
        id:        inf._id,
        name:      inf.name,
        email:     inf.email,
        handle:    inf.handle,
        tier:      inf.tier,
        promoCode: inf.promoCode,
      },
    });
  } catch (err) {
    req.log.error({ err }, "Influencer login error");
    res.status(500).json({ success: false, message: "Login failed." });
  }
});

router.get("/stats/:promoCode", async (req, res) => {
  try {
    const { promoCode } = req.params;
    const inf = await Influencer.findOne({ promoCode: promoCode.toUpperCase() });
    if (!inf) {
      res.status(404).json({ message: "Influencer not found." });
      return;
    }

    const orders = await Order.find({ promoCode: inf.promoCode });
    const totalSales   = orders.length;
    const totalRevenue = orders.reduce((s, o) => s + o.total, 0);
    const commission   = totalRevenue * (inf.commissionRate / 100);

    const now = new Date();
    const last30 = new Date(now.getTime() - 30 * 24 * 3600_000);
    const recentOrders = orders.filter((o) => o.createdAt >= last30);
    const recentRevenue = recentOrders.reduce((s, o) => s + o.total, 0);

    res.json({
      totalSales,
      totalRevenue,
      commission,
      recentSales:   recentOrders.length,
      recentRevenue,
      commissionRate: inf.commissionRate,
      tier:           inf.tier,
    });
  } catch (err) {
    req.log.error({ err }, "Influencer stats error");
    res.status(500).json({ message: "Failed to fetch stats." });
  }
});

export default router;
