import { useState } from "react";
import { Link } from "wouter";
import {
  Trash2, ShoppingBag, Tag, Check,
  AlertCircle, ArrowRight, ChevronLeft,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

const FREE_SHIP = 999;

export default function Cart() {
  const {
    items, updateQty, removeItem,
    promoCode, setPromoCode, promoResult, applyPromo, clearPromo,
    summary,
  } = useCart();

  const [promoLoading, setPromoLoading] = useState(false);
  const [removingId,   setRemovingId]   = useState<string | null>(null);

  async function handleApplyPromo() {
    if (!promoCode.trim()) return;
    setPromoLoading(true);
    await applyPromo();
    setPromoLoading(false);
  }

  function handleRemove(productId: string, size: string) {
    setRemovingId(`${productId}-${size}`);
    setTimeout(() => {
      removeItem(productId, size);
      setRemovingId(null);
    }, 280);
  }

  const toFreeShip = Math.max(0, FREE_SHIP - summary.subtotal);

  // ── Empty state ──
  if (items.length === 0) {
    return (
      <div style={s.page}>
        <Navbar />
        <div style={s.empty}>
          <div style={s.emptyIconWrap}>
            <ShoppingBag size={52} color="#1565C0" strokeWidth={1.5} />
          </div>
          <h2 style={s.emptyTitle}>Your bag is empty</h2>
          <p style={s.emptySub}>Looks like you haven't added anything yet. Let's fix that!</p>
          <Link href="/products" style={s.emptyBtn}>Browse Products</Link>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div style={s.page}>
      <Navbar />

      {/* ── Step indicator strip ── */}
      <div style={s.stepBar}>
        <div style={s.stepInner}>
          {["Cart", "Checkout", "Confirmation"].map((step, i) => (
            <div key={step} style={{ display: "flex", alignItems: "center", gap: 8 }}>
              {i > 0 && <div style={s.stepLine} />}
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <span style={{ ...s.stepNum, ...(i === 0 ? s.stepNumActive : {}) }}>{i + 1}</span>
                <span style={{ ...s.step, ...(i === 0 ? s.stepActive : {}) }}>{step}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div style={s.body} className="prw-cart-body">
        {/* ── Left: Items ── */}
        <div style={s.itemsCol}>
          <div style={s.sectionHead}>
            <h2 style={s.sectionTitle}>Shopping Bag</h2>
            <span style={s.itemCount}>{items.length} item{items.length !== 1 ? "s" : ""}</span>
          </div>

          {/* Free shipping progress bar */}
          {toFreeShip > 0 ? (
            <div style={s.shipBar}>
              <p style={s.shipBarText}>
                Add <strong>₹{toFreeShip.toLocaleString("en-IN")}</strong> more to get <strong>FREE delivery!</strong>
              </p>
              <div style={s.shipTrack}>
                <div style={{ ...s.shipFill, width: `${Math.min(100, (summary.subtotal / FREE_SHIP) * 100)}%` }} />
              </div>
              <p style={{ margin: "6px 0 0", fontSize: 11, color: "#9ca3af" }}>Free on orders above ₹{FREE_SHIP}</p>
            </div>
          ) : (
            <div style={{ ...s.shipBar, background: "#ECFDF5", borderColor: "#a7f3d0" }}>
              <p style={{ ...s.shipBarText, color: "#059669" }}>
                🎉 You've unlocked <strong>FREE delivery!</strong>
              </p>
            </div>
          )}

          {/* Cart items */}
          <div style={s.itemList}>
            {items.map((item) => {
              const key      = `${item.productId}-${item.size}`;
              const removing = removingId === key;
              return (
                <div key={key} style={{ ...s.itemRow, opacity: removing ? 0 : 1, transform: removing ? "translateX(20px)" : "translateX(0)", transition: "opacity .28s, transform .28s" }}>
                  {/* Image */}
                  <div style={s.itemImgWrap}>
                    <img
                      src={item.image || `https://placehold.co/100x120/A8D8EA/1A2A4A?text=${encodeURIComponent(item.name)}`}
                      alt={item.name}
                      style={s.itemImg}
                    />
                  </div>

                  {/* Details */}
                  <div style={s.itemDetails}>
                    <div style={s.itemTopRow}>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <p style={s.itemName}>{item.name}</p>
                        <p style={s.itemMeta}>Size: <strong>{item.size}</strong></p>
                        <p style={{ ...s.itemMeta, marginTop: 2 }}>₹{item.price.toLocaleString("en-IN")} each</p>
                      </div>
                      <button onClick={() => handleRemove(item.productId, item.size)} style={s.removeBtn} aria-label="Remove item">
                        <Trash2 size={15} />
                      </button>
                    </div>

                    <div style={s.itemBottomRow}>
                      {/* Qty */}
                      <div style={s.qtyWrap}>
                        <button onClick={() => updateQty(item.productId, item.size, item.quantity - 1)} style={s.qtyBtn}>−</button>
                        <span style={s.qtyNum}>{item.quantity}</span>
                        <button onClick={() => updateQty(item.productId, item.size, item.quantity + 1)} style={s.qtyBtn}>+</button>
                      </div>

                      {/* Total */}
                      <p style={s.itemTotal}>₹{(item.price * item.quantity).toLocaleString("en-IN")}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Promo Code */}
          <div style={s.promoBox}>
            <div style={s.promoHead}>
              <Tag size={15} color="#1565C0" />
              <span style={s.promoLabel}>Promo / Referral Code</span>
            </div>

            {promoResult?.valid ? (
              <div style={s.promoApplied}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <Check size={15} color="#059669" />
                  <span style={{ fontSize: 14, fontWeight: 700, color: "#059669" }}>{promoCode.toUpperCase()} applied!</span>
                  <span style={{ fontSize: 13, color: "#6b7280" }}>— {promoResult.message}</span>
                </div>
                <button onClick={clearPromo} style={s.promoRemove}>Remove</button>
              </div>
            ) : (
              <div style={s.promoRow}>
                <input
                  type="text"
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                  onKeyDown={(e) => e.key === "Enter" && handleApplyPromo()}
                  placeholder="Enter promo code"
                  style={s.promoInput}
                  maxLength={20}
                />
                <button
                  onClick={handleApplyPromo}
                  disabled={!promoCode.trim() || promoLoading}
                  style={{ ...s.promoBtn, opacity: (!promoCode.trim() || promoLoading) ? 0.6 : 1 }}
                >
                  {promoLoading ? "…" : "Apply"}
                </button>
              </div>
            )}

            {promoResult && !promoResult.valid && (
              <div style={s.promoError}>
                <AlertCircle size={14} />
                <span>{promoResult.message}</span>
              </div>
            )}
          </div>
        </div>

        {/* ── Right: Order Summary ── */}
        <aside style={s.summaryCol}>
          <div style={s.summaryCard} className="prw-cart-summary-card">
            <h3 style={s.summaryTitle}>Order Summary</h3>

            <div style={s.summaryRows}>
              <div style={s.summaryRow}>
                <span>Subtotal ({items.reduce((n, i) => n + i.quantity, 0)} items)</span>
                <span>₹{summary.subtotal.toLocaleString("en-IN")}</span>
              </div>
              {summary.discountAmount > 0 && (
                <div style={{ ...s.summaryRow, color: "#059669" }}>
                  <span>Promo Discount</span>
                  <span>−₹{summary.discountAmount.toLocaleString("en-IN")}</span>
                </div>
              )}
              <div style={s.summaryRow}>
                <span>Shipping</span>
                <span style={summary.shipping === 0 ? { color: "#059669", fontWeight: 600 } : {}}>
                  {summary.shipping === 0 ? "FREE" : `₹${summary.shipping}`}
                </span>
              </div>
              {summary.shipping > 0 && (
                <p style={s.freeShipHint}>Free on orders above ₹{FREE_SHIP}. You're ₹{toFreeShip.toLocaleString("en-IN")} away.</p>
              )}
            </div>

            <div style={s.summaryDivider} />

            <div style={s.summaryTotal}>
              <span>Total</span>
              <span>₹{summary.total.toLocaleString("en-IN")}</span>
            </div>
            {summary.discountAmount > 0 && (
              <p style={s.savingNote}>🎉 You're saving ₹{summary.discountAmount.toLocaleString("en-IN")} on this order!</p>
            )}

            <Link href="/checkout" style={s.checkoutBtn}>
              Proceed to Checkout <ArrowRight size={17} />
            </Link>

            <div style={s.secureNote}>🔒 Secure checkout · All payments encrypted</div>

            <div style={s.payLogos}>
              {["Visa", "Mastercard", "UPI", "Net Banking", "COD"].map((p) => (
                <span key={p} style={s.payLogo}>{p}</span>
              ))}
            </div>
          </div>

          <Link href="/products" style={s.continueShopping}>
            <ChevronLeft size={15} /> Continue Shopping
          </Link>
        </aside>
      </div>

      {/* ── Mobile sticky CTA (shown only on ≤767px via CSS) ── */}
      <div className="prw-cart-mobile-cta" style={{ position: "fixed", bottom: 64, left: 0, right: 0, zIndex: 90, background: "#fff", borderTop: "1px solid #e5e7eb", padding: "10px 16px", gap: 10, alignItems: "center", boxShadow: "0 -2px 16px rgba(0,0,0,.1)" }}>
        <div style={{ flex: 1 }}>
          <p style={{ margin: 0, fontSize: 13, color: "#6b7280", fontFamily: "'DM Sans', sans-serif" }}>Total</p>
          <p style={{ margin: 0, fontWeight: 800, fontSize: 18, color: "#1A2A4A", fontFamily: "'DM Sans', sans-serif" }}>₹{summary.total.toLocaleString("en-IN")}</p>
        </div>
        <Link href="/checkout" style={{ flex: 1, height: 46, background: "#1565C0", color: "#fff", border: "none", borderRadius: 8, fontWeight: 700, fontSize: 15, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, fontFamily: "'DM Sans', sans-serif", textDecoration: "none" }}>
          Place Order →
        </Link>
      </div>

      <Footer />
    </div>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────
const s: Record<string, React.CSSProperties> = {
  page: { fontFamily: "'DM Sans', sans-serif", minHeight: "100vh", background: "#f8fafc", color: "#1A2A4A" },

  stepBar:     { background: "#fff", borderBottom: "1px solid #e5e7eb" },
  stepInner:   { maxWidth: 1200, margin: "0 auto", padding: "12px 24px", display: "flex", alignItems: "center", gap: 8 },
  stepLine:    { width: 32, height: 1, background: "#d1d5db" },
  step:        { fontSize: 13, color: "#9ca3af", fontWeight: 500 },
  stepActive:  { color: "#1A2A4A", fontWeight: 700 },
  stepNum:     { width: 22, height: 22, borderRadius: "50%", background: "#e5e7eb", color: "#9ca3af", fontSize: 11, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center" },
  stepNumActive:{ background: "#1565C0", color: "#fff" },

  body:       { maxWidth: 1200, margin: "0 auto", padding: "32px 24px 60px", display: "grid", gridTemplateColumns: "1fr 380px", gap: 28, alignItems: "start" },
  itemsCol:   { display: "flex", flexDirection: "column", gap: 16 },

  sectionHead:  { display: "flex", alignItems: "baseline", justifyContent: "space-between" },
  sectionTitle: { fontFamily: "'Playfair Display', serif", fontSize: 24, fontWeight: 700, margin: 0 },
  itemCount:    { fontSize: 14, color: "#6b7280" },

  shipBar:     { background: "#EFF6FF", border: "1px solid #bfdbfe", borderRadius: 10, padding: "14px 18px" },
  shipBarText: { margin: "0 0 8px", fontSize: 13, color: "#1e40af" },
  shipTrack:   { height: 6, background: "#dbeafe", borderRadius: 4, overflow: "hidden" },
  shipFill:    { height: "100%", background: "#1565C0", borderRadius: 4, transition: "width .4s" },

  itemList:    { display: "flex", flexDirection: "column", background: "#fff", borderRadius: 14, border: "1.5px solid #e5e7eb", overflow: "hidden" },
  itemRow:     { display: "flex", gap: 16, padding: "20px", borderBottom: "1px solid #f3f4f6", alignItems: "flex-start" },
  itemImgWrap: { width: 96, height: 114, flexShrink: 0, borderRadius: 10, overflow: "hidden", background: "#f3f4f6", border: "1px solid #e5e7eb" },
  itemImg:     { width: "100%", height: "100%", objectFit: "cover" },
  itemDetails: { flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 12 },
  itemTopRow:  { display: "flex", gap: 8 },
  itemName:    { margin: "0 0 4px", fontWeight: 700, fontSize: 15, color: "#1A2A4A", lineHeight: 1.3 },
  itemMeta:    { margin: 0, fontSize: 12, color: "#6b7280" },
  removeBtn:   { background: "none", border: "none", cursor: "pointer", color: "#d1d5db", padding: 4, borderRadius: 6, display: "flex", flexShrink: 0, transition: "color .2s" },
  itemBottomRow: { display: "flex", justifyContent: "space-between", alignItems: "center" },
  qtyWrap:     { display: "flex", alignItems: "center", border: "1.5px solid #e5e7eb", borderRadius: 8, overflow: "hidden" },
  qtyBtn:      { width: 34, height: 34, background: "#f8fafc", border: "none", cursor: "pointer", fontSize: 18, fontWeight: 300, color: "#374151", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "inherit" },
  qtyNum:      { width: 36, textAlign: "center", fontWeight: 700, fontSize: 15, color: "#1A2A4A" },
  itemTotal:   { fontWeight: 800, fontSize: 16, color: "#1565C0", margin: 0 },

  promoBox:   { background: "#fff", borderRadius: 14, border: "1.5px solid #e5e7eb", padding: "20px" },
  promoHead:  { display: "flex", alignItems: "center", gap: 8, marginBottom: 12 },
  promoLabel: { fontWeight: 700, fontSize: 14, color: "#1A2A4A" },
  promoRow:   { display: "flex", gap: 10 },
  promoInput: { flex: 1, padding: "11px 14px", border: "1.5px solid #d1d5db", borderRadius: 8, fontSize: 14, outline: "none", fontFamily: "'DM Sans', sans-serif", letterSpacing: "1px", textTransform: "uppercase", color: "#1A2A4A" },
  promoBtn:   { padding: "11px 22px", background: "#1565C0", color: "#fff", border: "none", borderRadius: 8, fontWeight: 700, cursor: "pointer", fontSize: 14, whiteSpace: "nowrap", fontFamily: "'DM Sans', sans-serif" },
  promoApplied: { display: "flex", justifyContent: "space-between", alignItems: "center", background: "#ECFDF5", borderRadius: 8, padding: "10px 14px", border: "1px solid #a7f3d0" },
  promoRemove:  { background: "none", border: "none", cursor: "pointer", color: "#6b7280", fontSize: 13, textDecoration: "underline", fontFamily: "inherit" },
  promoError:   { display: "flex", alignItems: "center", gap: 6, marginTop: 8, fontSize: 13, color: "#b91c1c" },

  summaryCol:  { display: "flex", flexDirection: "column", gap: 12 },
  summaryCard: { background: "#fff", borderRadius: 14, border: "1.5px solid #e5e7eb", padding: "24px", position: "sticky", top: 24 },
  summaryTitle:{ fontFamily: "'Playfair Display', serif", fontSize: 20, fontWeight: 700, margin: "0 0 20px", color: "#1A2A4A" },
  summaryRows: { display: "flex", flexDirection: "column", gap: 12, marginBottom: 16 },
  summaryRow:  { display: "flex", justifyContent: "space-between", fontSize: 14, color: "#374151" },
  freeShipHint:{ margin: "-6px 0 0", fontSize: 12, color: "#9ca3af" },
  summaryDivider: { height: 1, background: "#f3f4f6", margin: "4px 0 16px" },
  summaryTotal:{ display: "flex", justifyContent: "space-between", fontSize: 18, fontWeight: 800, color: "#1A2A4A", marginBottom: 6 },
  savingNote:  { fontSize: 13, color: "#059669", margin: "4px 0 16px", background: "#ECFDF5", padding: "8px 12px", borderRadius: 8 },
  checkoutBtn: { display: "flex", alignItems: "center", justifyContent: "center", gap: 8, padding: "15px", background: "#1565C0", color: "#fff", borderRadius: 10, fontWeight: 700, fontSize: 16, textDecoration: "none", marginBottom: 12, transition: "background .2s" },
  secureNote:  { textAlign: "center", fontSize: 12, color: "#9ca3af", marginBottom: 14 },
  payLogos:    { display: "flex", flexWrap: "wrap", gap: 6, justifyContent: "center" },
  payLogo:     { fontSize: 11, padding: "3px 8px", border: "1px solid #e5e7eb", borderRadius: 4, color: "#6b7280", fontWeight: 600 },
  continueShopping: { display: "flex", alignItems: "center", justifyContent: "center", gap: 4, fontSize: 14, color: "#1565C0", textDecoration: "none", fontWeight: 600 },

  empty:       { display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "50vh", textAlign: "center", padding: "60px 24px" },
  emptyIconWrap: { width: 100, height: 100, background: "#EFF6FF", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 24 },
  emptyTitle:  { fontFamily: "'Playfair Display', serif", fontSize: 28, fontWeight: 700, margin: "0 0 12px" },
  emptySub:    { fontSize: 15, color: "#6b7280", margin: "0 0 28px", maxWidth: 360 },
  emptyBtn:    { display: "inline-block", padding: "14px 32px", background: "#1565C0", color: "#fff", borderRadius: 10, fontWeight: 700, fontSize: 15, textDecoration: "none" },
};
