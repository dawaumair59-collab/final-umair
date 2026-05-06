import { Router } from "express";
import jwt from "jsonwebtoken";
import Order from "../models/Order";
import Product from "../models/Product";
import User from "../models/User";
import Influencer from "../models/Influencer";
import { protect, adminOnly } from "../middlewares/auth";

const router = Router();

function signToken(id: string, role: string): string {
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

    const user = await User.findOne({ email });
    if (!user || user.role !== "admin") {
      res.status(401).json({ success: false, message: "Invalid credentials." });
      return;
    }

    const match = await user.comparePassword(password);
    if (!match) {
      res.status(401).json({ success: false, message: "Invalid credentials." });
      return;
    }

    const token = signToken(String(user._id), user.role);

    res.json({
      success: true,
      token,
      admin: {
        id:    user._id,
        name:  user.name,
        email: user.email,
        role:  user.role,
      },
    });
  } catch (err) {
    req.log.error({ err }, "Admin login error");
    res.status(500).json({ success: false, message: "Login failed." });
  }
});

router.use(protect, adminOnly);

router.get("/stats", async (req, res) => {
  try {
    const [totalProducts, totalUsers, orders] = await Promise.all([
      Product.countDocuments(),
      User.countDocuments({ role: "user" }),
      Order.find().sort({ createdAt: -1 }).lean(),
    ]);

    const totalOrders  = orders.length;
    const totalRevenue = orders
      .filter((o) => o.paymentStatus === "paid" || o.paymentMethod === "cod")
      .reduce((sum, o) => sum + o.total, 0);

    const now      = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const todayOrders = orders.filter((o) => new Date(o.createdAt) >= todayStart);
    const todayRevenue = todayOrders.reduce((sum, o) => sum + o.total, 0);
    const pendingOrders = orders.filter((o) => o.orderStatus === "placed" || o.orderStatus === "confirmed").length;

    const weeklyRevenue: { date: string; revenue: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d     = new Date(now);
      d.setDate(d.getDate() - i);
      const start = new Date(d.getFullYear(), d.getMonth(), d.getDate());
      const end   = new Date(start.getTime() + 86_400_000);
      const dayRevenue = orders
        .filter((o) => {
          const t = new Date(o.createdAt).getTime();
          return t >= start.getTime() && t < end.getTime();
        })
        .reduce((sum, o) => sum + o.total, 0);
      weeklyRevenue.push({
        date:    d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric" }),
        revenue: dayRevenue,
      });
    }

    const productSales: Record<string, { name: string; sold: number; revenue: number }> = {};
    for (const o of orders) {
      for (const item of o.items) {
        if (!productSales[item.name]) productSales[item.name] = { name: item.name, sold: 0, revenue: 0 };
        productSales[item.name]!.sold    += item.quantity;
        productSales[item.name]!.revenue += item.price * item.quantity;
      }
    }
    const topProducts = Object.values(productSales)
      .sort((a, b) => b.sold - a.sold)
      .slice(0, 5);

    const recentOrders = orders.slice(0, 10).map((o) => {
      const addr = o.shippingAddress as Record<string, string> | undefined;
      const customerName = o.customerName
        || (addr?.name) || (addr?.fullName)
        || "Guest";
      return {
        _id:           o._id,
        orderId:       (o as { orderId?: string }).orderId ?? String(o._id).slice(-8).toUpperCase(),
        customerName,
        customerPhone: o.customerPhone ?? addr?.phone,
        totalAmount:   o.total,
        status:        o.orderStatus,
        paymentMethod: o.paymentMethod,
        createdAt:     o.createdAt,
      };
    });

    res.json({
      todayOrders:   todayOrders.length,
      todayRevenue,
      totalOrders,
      totalRevenue,
      pendingOrders,
      totalProducts,
      totalUsers,
      topProducts,
      recentOrders,
      weeklyRevenue,
    });
  } catch (err) {
    req.log.error({ err }, "Admin stats error");
    res.status(500).json({ message: "Failed to fetch stats." });
  }
});

router.get("/orders", async (req, res) => {
  try {
    const { status, page = "1", limit = "20" } = req.query as {
      status?: string; page?: string; limit?: string;
    };

    const query: Record<string, unknown> = {};
    if (status) query["orderStatus"] = status.toLowerCase();

    const pageNum  = Math.max(1, Number(page));
    const limitNum = Math.min(Number(limit) || 20, 200);
    const skip     = (pageNum - 1) * limitNum;

    const [orders, total] = await Promise.all([
      Order.find(query).sort({ createdAt: -1 }).skip(skip).limit(limitNum),
      Order.countDocuments(query),
    ]);

    res.json({ orders, total, page: pageNum, pages: Math.ceil(total / limitNum) });
  } catch (err) {
    req.log.error({ err }, "Admin list orders error");
    res.status(500).json({ message: "Failed to fetch orders." });
  }
});

router.get("/customers", async (req, res) => {
  try {
    const { page = "1", limit = "50", search } = req.query as {
      page?: string; limit?: string; search?: string;
    };

    const query: Record<string, unknown> = { role: "user" };
    if (search) {
      const re = new RegExp(String(search), "i");
      query["$or"] = [{ name: re }, { email: re }];
    }

    const pageNum  = Math.max(1, Number(page));
    const limitNum = Math.min(Number(limit) || 50, 200);
    const skip     = (pageNum - 1) * limitNum;

    const [customers, total] = await Promise.all([
      User.find(query).select("-password").sort({ createdAt: -1 }).skip(skip).limit(limitNum),
      User.countDocuments(query),
    ]);

    res.json({ customers, total, page: pageNum, pages: Math.ceil(total / limitNum) });
  } catch (err) {
    req.log.error({ err }, "Admin list customers error");
    res.status(500).json({ message: "Failed to fetch customers." });
  }
});

router.get("/influencers", async (req, res) => {
  try {
    const influencers = await Influencer.find().sort({ createdAt: -1 });
    res.json(influencers);
  } catch (err) {
    req.log.error({ err }, "Admin list influencers error");
    res.status(500).json({ message: "Failed to fetch influencers." });
  }
});

router.post("/influencers", async (req, res) => {
  try {
    const { name, email, password, handle, tier, promoCode, commissionRate } = req.body as {
      name: string; email: string; password: string;
      handle: string; tier?: "Bronze" | "Silver" | "Gold";
      promoCode: string; commissionRate?: number;
    };

    if (!name || !email || !password || !handle || !promoCode) {
      res.status(400).json({ message: "name, email, password, handle and promoCode are required." });
      return;
    }

    const inf = await Influencer.create({ name, email, password, handle, tier, promoCode, commissionRate });
    res.status(201).json(inf);
  } catch (err: unknown) {
    req.log.error({ err }, "Admin create influencer error");
    const msg = err instanceof Error ? err.message : "Failed to create influencer.";
    res.status(400).json({ message: msg });
  }
});

router.put("/influencers/:id", async (req, res) => {
  try {
    const { password, ...rest } = req.body as Record<string, unknown>;
    const update: Record<string, unknown> = { ...rest };

    if (password) {
      const bcrypt = await import("bcryptjs");
      update["password"] = await bcrypt.hash(String(password), 10);
    }

    const inf = await Influencer.findByIdAndUpdate(req.params["id"], update, {
      new: true, runValidators: true,
    });
    if (!inf) {
      res.status(404).json({ message: "Influencer not found." });
      return;
    }
    res.json(inf);
  } catch (err) {
    req.log.error({ err }, "Admin update influencer error");
    res.status(400).json({ message: "Failed to update influencer." });
  }
});

router.delete("/influencers/:id", async (req, res) => {
  try {
    const inf = await Influencer.findByIdAndDelete(req.params["id"]);
    if (!inf) {
      res.status(404).json({ message: "Influencer not found." });
      return;
    }
    res.json({ message: "Influencer deleted." });
  } catch (err) {
    req.log.error({ err }, "Admin delete influencer error");
    res.status(500).json({ message: "Failed to delete influencer." });
  }
});

router.get("/products", async (req, res) => {
  try {
    const { page = "1", limit = "50", category, search } = req.query as {
      page?: string; limit?: string; category?: string; search?: string;
    };

    const query: Record<string, unknown> = {};
    if (category && category !== "All") query["category"] = category;
    if (search) query["name"] = new RegExp(String(search), "i");

    const pageNum  = Math.max(1, Number(page));
    const limitNum = Math.min(Number(limit) || 50, 200);
    const skip     = (pageNum - 1) * limitNum;

    const [products, total] = await Promise.all([
      Product.find(query).sort({ createdAt: -1 }).skip(skip).limit(limitNum),
      Product.countDocuments(query),
    ]);

    res.json({ products, total, page: pageNum, pages: Math.ceil(total / limitNum) });
  } catch (err) {
    req.log.error({ err }, "Admin list products error");
    res.status(500).json({ message: "Failed to fetch products." });
  }
});

export default router;
