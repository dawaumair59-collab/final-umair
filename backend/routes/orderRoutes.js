import { Router } from "express";
import {
  validatePromo,
  createOrder,
  getMyOrders,
  getOrderById,
  getAllOrders,
  updateOrderStatus,
  createRazorpayOrder,
  placeOrder,
  trackOrder,
} from "../controllers/orderController.js";
import { authenticate, isAdmin } from "../middleware/auth.js";

const router = Router();

/**
 * POST /api/orders/validate-promo
 * Public — validate a promo code and calculate the discount before checkout.
 *
 * Body:   { promoCode: "RAHUL10", cartTotal: 1200 }
 *
 * Success: { valid: true, promoCode, discountPercent, discountAmount,
 *             afterDiscount, shippingCharge, finalTotal,
 *             influencerId, influencerName }
 *
 * Failure: { valid: false, message: "Invalid promo code." }
 *
 * NOTE: This route must be defined BEFORE "/:id" to avoid Express
 * treating "validate-promo" as a MongoDB ObjectId parameter.
 */
router.post("/validate-promo", validatePromo);

/**
 * POST /api/orders
 * Protected (customer) — place a new order.
 *
 * Body: {
 *   items: [{ productId, quantity, size? }],
 *   shippingAddress: { fullName, phone, addressLine1, city, state, pincode },
 *   paymentMethod: "razorpay" | "cod",
 *   promoCode?:    "RAHUL10",
 *   affiliateSlug?: "rahul"
 * }
 *
 * Response: { success, message, order }
 */
router.post("/", authenticate, createOrder);

/**
 * GET /api/orders/my
 * Protected (customer) — paginated order history for the logged-in user.
 *
 * Query: page, limit
 * Response: { success, total, page, pages, orders[] }
 *
 * NOTE: Also defined before "/:id" to avoid route shadowing.
 */
router.get("/my", authenticate, getMyOrders);

/**
 * GET /api/orders
 * Admin only — list all orders with optional status filter.
 *
 * Query: status, page, limit
 * Response: { success, total, page, pages, orders[] }
 */
router.get("/", authenticate, isAdmin, getAllOrders);

/**
 * GET /api/orders/:id
 * Protected — customer can view their own order, admin can view any.
 *
 * Response: { success, order }
 */
router.get("/:id", authenticate, getOrderById);

/**
 * PUT /api/orders/:id/status
 * Admin only — update order status with an optional note.
 *
 * Body: { orderStatus: "shipped", note?: "Dispatched via Delhivery", cancellationReason?: "..." }
 * Response: { success, message, order }
 */
router.put("/:id/status", authenticate, isAdmin, updateOrderStatus);

/**
 * POST /api/orders/create-razorpay-order
 * Protected (customer) — creates a Razorpay order for the checkout amount.
 * Call this when the user clicks "Pay with Razorpay" — before opening the modal.
 *
 * Body:     { amount: 1199, currency?: "INR", receipt?: "cart_abc" }
 * Response: { success, razorpayOrderId, amount (paise), currency, keyId }
 */
router.post("/create-razorpay-order", authenticate, createRazorpayOrder);

/**
 * POST /api/orders/place
 * Protected (customer) — unified order placement for Razorpay and COD.
 *
 * Body: {
 *   items:              [{ productId, quantity, size? }],
 *   shippingAddress:    { fullName, phone, addressLine1, addressLine2?, city, state, pincode },
 *   paymentMethod:      "razorpay" | "cod",
 *   razorpayOrderId?:   "order_xxx",        ← required for Razorpay
 *   razorpayPaymentId?: "pay_xxx",          ← required for Razorpay
 *   razorpaySignature?: "abc123...",        ← required for Razorpay
 *   promoCode?:         "RAHUL10",
 *   affiliateSlug?:     "rahul",
 * }
 *
 * Razorpay flow: verifies HMAC signature → marks paymentStatus "paid" → saves order
 * COD flow:      saves order directly with paymentStatus "pending"
 * Both flows:    deduct stock, send confirmation email
 *
 * Response: { success, message, orderId, order }
 */
router.post("/place", authenticate, placeOrder);

/**
 * GET /api/orders/track
 * Public — track an order without logging in.
 * Use this for the "Track My Order" page.
 *
 * Query:  ?orderId=PRW-2024-0001   (exact order ID)
 *    OR   ?phone=9876543210        (returns last 5 orders for that phone)
 *
 * Response: { success, orders: [{ orderId, orderStatus, items, statusHistory, shippingTo, ... }] }
 * Note: full address details are stripped for privacy — only city/state/pincode returned.
 */
router.get("/track", trackOrder);

export default router;
