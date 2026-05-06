import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import affiliateCookie from "./middleware/affiliateCookie.js";
import authRoutes       from "./routes/authRoutes.js";
import productRoutes    from "./routes/productRoutes.js";
import orderRoutes      from "./routes/orderRoutes.js";
import uploadRoutes     from "./routes/uploadRoutes.js";
import influencerRoutes from "./routes/influencerRoutes.js";

const app = express();

// --- CORS ---
app.use(
  cors({
    origin:      process.env.FRONTEND_URL ?? "http://localhost:5173",
    credentials: true, // required for cookies to work cross-origin
  }),
);

// --- Body parsing ---
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

// --- Cookie parsing (needed for httpOnly auth + affiliate cookies) ---
app.use(cookieParser(process.env.COOKIE_SECRET));

// --- Rate limiting ---
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max:      200,
    standardHeaders: true,
    legacyHeaders:   false,
    message: { success: false, message: "Too many requests. Please try again later." },
  }),
);

// --- Affiliate cookie middleware ---
// Runs on every request. Sets "affiliateRef" cookie when ?ref= is in the URL.
// Must run AFTER cookieParser and BEFORE API routes.
app.use(affiliateCookie);

// --- API Routes ---
app.use("/api/auth",        authRoutes);
app.use("/api/products",   productRoutes);
app.use("/api/orders",     orderRoutes);
app.use("/api/upload",     uploadRoutes);
app.use("/api/influencer", influencerRoutes);

// --- Health check ---
app.get("/api/health", (_req, res) => {
  res.json({ success: true, status: "ok", timestamp: new Date().toISOString() });
});

// --- 404 handler ---
app.use((_req, res) => {
  res.status(404).json({ success: false, message: "Route not found." });
});

// --- Global error handler ---
app.use((err, _req, res, _next) => {
  console.error("Unhandled error:", err);
  res.status(err.status ?? 500).json({
    success: false,
    message: err.message ?? "An unexpected error occurred.",
  });
});

export default app;
