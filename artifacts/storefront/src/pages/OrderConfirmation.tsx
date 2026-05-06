import { useEffect, useState } from "react";
import { useRoute, Link } from "wouter";
import { CheckCircle, Package, Truck, MapPin, Phone, Copy, Check } from "lucide-react";

interface OrderData {
  orderId: string;
  paymentMethod: string;
  shippingAddress: {
    name: string; phone: string; address: string; city: string; state: string; pincode: string;
  };
  items: { productId: string; name: string; price: number; size: string; quantity: number; image: string }[];
  subtotal: number;
  discountAmount: number;
  shippingCharge: number;
  totalAmount: number;
}

export default function OrderConfirmation() {
  const [, params]  = useRoute("/order-confirmation/:orderId");
  const orderId     = params?.orderId ?? "";
  const [order, setOrder] = useState<OrderData | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const stored = sessionStorage.getItem("prw-order");
    if (stored) {
      try { setOrder(JSON.parse(stored)); } catch { /* ignore */ }
    }
  }, []);

  function copyOrderId() {
    navigator.clipboard.writeText(orderId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  const isCOD = order?.paymentMethod === "cod";

  return (
    <div style={s.page}>
      {/* Top bar */}
      <div style={s.topbar}>
        <div style={s.topbarInner}>
          <Link href="/" style={s.brand}>
            <span style={{ fontSize: 22 }}>☂</span>
            <span style={s.brandText}>PRINCE RAINWEAR</span>
          </Link>
          <div style={s.steps}>
            {["Cart", "Checkout", "Confirmation"].map((step, i) => (
              <div key={step} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                {i > 0 && <div style={s.stepLine} />}
                <span style={{ ...s.step, ...(i === 2 ? s.stepActive : {}) }}>{step}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div style={s.container}>
        {/* ── Success banner ── */}
        <div style={s.banner}>
          <div style={s.checkCircle}>
            <CheckCircle size={56} color="#059669" strokeWidth={1.5} />
          </div>
          <div>
            <h1 style={s.bannerTitle}>Order Placed Successfully! 🎉</h1>
            <p style={s.bannerSub}>
              {isCOD
                ? "Your order has been confirmed! Keep cash ready for delivery."
                : "Your payment was successful and your order is confirmed!"}
            </p>
          </div>
        </div>

        {/* ── Order ID ── */}
        <div style={s.orderIdCard}>
          <div style={s.orderIdRow}>
            <div>
              <p style={s.orderIdLabel}>Order ID</p>
              <p style={s.orderIdVal}>{orderId}</p>
            </div>
            <button onClick={copyOrderId} style={s.copyBtn}>
              {copied ? <><Check size={14} /> Copied!</> : <><Copy size={14} /> Copy</>}
            </button>
          </div>
          <p style={s.orderNote}>
            📧 A confirmation email has been sent to you. You can track your order using this ID.
          </p>
        </div>

        {/* ── Order timeline ── */}
        <div style={s.timeline}>
          {[
            { icon: <CheckCircle size={20} color="#fff" />, label: "Order Confirmed",  sub: "Just now",            done: true },
            { icon: <Package     size={20} color="#fff" />, label: "Being Processed",  sub: "1–2 business days",   done: false },
            { icon: <Truck       size={20} color="#fff" />, label: "Out for Delivery",  sub: "3–5 business days",   done: false },
            { icon: <MapPin      size={20} color="#fff" />, label: "Delivered",         sub: "At your doorstep",    done: false },
          ].map((step, i, arr) => (
            <div key={step.label} style={{ display: "flex", alignItems: "flex-start", gap: 0, flex: 1 }}>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                <div style={{ ...s.timelineDot, background: step.done ? "#059669" : "#d1d5db" }}>
                  {step.icon}
                </div>
                {i < arr.length - 1 && (
                  <div style={{ ...s.timelineLine, background: step.done ? "#059669" : "#e5e7eb" }} />
                )}
              </div>
              <div style={{ marginLeft: 12, paddingBottom: 24, flex: 1 }}>
                <p style={{ margin: "0 0 2px", fontWeight: step.done ? 700 : 500, fontSize: 14, color: step.done ? "#059669" : "#9ca3af" }}>{step.label}</p>
                <p style={{ margin: 0, fontSize: 12, color: "#9ca3af" }}>{step.sub}</p>
              </div>
            </div>
          ))}
        </div>

        <div style={s.grid}>
          {/* ── Items ── */}
          {order && (
            <div style={s.card}>
              <h3 style={s.cardTitle}>
                <Package size={18} color="#1565C0" /> Items Ordered
              </h3>
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                {order.items.map((item, i) => (
                  <div key={i} style={s.itemRow}>
                    <div style={s.itemImg}>
                      <img src={item.image || `https://placehold.co/64x72/A8D8EA/1A2A4A?text=☂`} alt={item.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={s.itemName}>{item.name}</p>
                      <p style={s.itemMeta}>Size: {item.size} · Qty: {item.quantity}</p>
                    </div>
                    <span style={s.itemPrice}>₹{(item.price * item.quantity).toLocaleString("en-IN")}</span>
                  </div>
                ))}
              </div>
              <div style={s.divider} />
              <div style={s.totals}>
                <TotRow label="Subtotal" value={`₹${order.subtotal.toLocaleString("en-IN")}`} />
                {order.discountAmount > 0 && <TotRow label="Discount" value={`−₹${order.discountAmount.toLocaleString("en-IN")}`} color="#059669" />}
                <TotRow label="Shipping"  value={order.shippingCharge === 0 ? "FREE" : `₹${order.shippingCharge}`} color={order.shippingCharge === 0 ? "#059669" : undefined} />
                <TotRow label="Total"     value={`₹${order.totalAmount.toLocaleString("en-IN")}`} bold />
              </div>
            </div>
          )}

          {/* ── Delivery & Payment ── */}
          {order && (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div style={s.card}>
                <h3 style={s.cardTitle}><MapPin size={18} color="#1565C0" /> Delivery Address</h3>
                <p style={s.addrName}>{order.shippingAddress.name}</p>
                <p style={s.addrLine}>{order.shippingAddress.address}</p>
                <p style={s.addrLine}>{order.shippingAddress.city}, {order.shippingAddress.state} — {order.shippingAddress.pincode}</p>
                <div style={s.addrPhone}><Phone size={13} />{order.shippingAddress.phone}</div>
              </div>

              <div style={s.card}>
                <h3 style={s.cardTitle}>
                  {isCOD ? <Truck size={18} color="#059669" /> : <CheckCircle size={18} color="#059669" />}
                  Payment
                </h3>
                <div style={{ ...s.payStatus, background: isCOD ? "#fffbeb" : "#ECFDF5", borderColor: isCOD ? "#fde68a" : "#a7f3d0" }}>
                  <span style={{ ...s.payStatusDot, background: isCOD ? "#F59E0B" : "#059669" }} />
                  <span style={{ fontSize: 14, fontWeight: 700, color: isCOD ? "#92400e" : "#065f46" }}>
                    {isCOD ? "Cash on Delivery" : "Paid Online"}
                  </span>
                </div>
                {isCOD && (
                  <p style={{ fontSize: 13, color: "#6b7280", marginTop: 10 }}>
                    Please keep exact change of <strong>₹{order.totalAmount.toLocaleString("en-IN")}</strong> ready for the delivery executive.
                  </p>
                )}
              </div>

              {/* Need help */}
              <div style={s.helpCard}>
                <p style={s.helpTitle}>Need help with your order?</p>
                <a
                  href={`https://wa.me/919876543210?text=Hi!%20My%20Order%20ID%20is%20${orderId}%20and%20I%20need%20help.`}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={s.whatsappBtn}
                >
                  💬 WhatsApp Support
                </a>
                <Link href={`/track?orderId=${orderId}`} style={s.trackLink}>Track Order →</Link>
              </div>
            </div>
          )}
        </div>

        {/* ── Actions ── */}
        <div style={s.actions}>
          <Link href="/products" style={s.shopBtn}>Continue Shopping</Link>
          <Link href="/" style={s.homeBtn}>Go to Homepage</Link>
        </div>
      </div>
    </div>
  );
}

function TotRow({ label, value, color, bold }: { label: string; value: string; color?: string; bold?: boolean }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", fontSize: bold ? 16 : 14, fontWeight: bold ? 800 : 400, color: color ?? "#374151", padding: "4px 0" }}>
      <span>{label}</span><span style={{ color: color ?? (bold ? "#1A2A4A" : "#374151") }}>{value}</span>
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  page:        { fontFamily: "'DM Sans', sans-serif", minHeight: "100vh", background: "#f8fafc", color: "#1A2A4A" },
  topbar:      { background: "#1A2A4A", padding: "0 24px" },
  topbarInner: { maxWidth: 1200, margin: "0 auto", height: 60, display: "flex", alignItems: "center", justifyContent: "space-between" },
  brand:       { display: "flex", alignItems: "center", gap: 10, textDecoration: "none", color: "#fff" },
  brandText:   { fontWeight: 800, fontSize: 13, letterSpacing: "1.5px" },
  steps:       { display: "flex", alignItems: "center", gap: 8 },
  step:        { fontSize: 13, color: "rgba(255,255,255,.5)", fontWeight: 500 },
  stepActive:  { color: "#A8D8EA", fontWeight: 700 },
  stepLine:    { width: 28, height: 1, background: "rgba(255,255,255,.2)" },

  container: { maxWidth: 1000, margin: "0 auto", padding: "36px 24px 60px" },

  banner:       { background: "linear-gradient(135deg, #ECFDF5 0%, #EFF6FF 100%)", borderRadius: 16, padding: "28px 32px", display: "flex", alignItems: "center", gap: 24, marginBottom: 24, border: "1.5px solid #a7f3d0" },
  checkCircle:  { width: 80, height: 80, background: "#fff", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, boxShadow: "0 4px 16px rgba(5,150,105,.15)" },
  bannerTitle:  { fontFamily: "'Playfair Display', serif", fontSize: 26, fontWeight: 700, margin: "0 0 6px", color: "#1A2A4A" },
  bannerSub:    { margin: 0, fontSize: 15, color: "#4b5563", lineHeight: 1.5 },

  orderIdCard:  { background: "#fff", borderRadius: 14, border: "1.5px solid #e5e7eb", padding: "20px 24px", marginBottom: 24 },
  orderIdRow:   { display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 },
  orderIdLabel: { margin: "0 0 4px", fontSize: 12, fontWeight: 700, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.7px" },
  orderIdVal:   { margin: 0, fontFamily: "monospace", fontSize: 18, fontWeight: 800, color: "#1565C0", letterSpacing: "1px" },
  copyBtn:      { display: "flex", alignItems: "center", gap: 6, padding: "8px 14px", background: "#EFF6FF", border: "1px solid #bfdbfe", borderRadius: 8, color: "#1565C0", fontWeight: 700, fontSize: 13, cursor: "pointer", flexShrink: 0 },
  orderNote:    { margin: 0, fontSize: 13, color: "#6b7280", lineHeight: 1.6 },

  timeline:     { background: "#fff", borderRadius: 14, border: "1.5px solid #e5e7eb", padding: "24px 28px", marginBottom: 24 },
  timelineDot:  { width: 40, height: 40, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 },
  timelineLine: { width: 2, flex: 1, minHeight: 24, margin: "4px 0" },

  grid: { display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: 20, marginBottom: 28 },

  card:       { background: "#fff", borderRadius: 14, border: "1.5px solid #e5e7eb", padding: "22px 24px" },
  cardTitle:  { fontFamily: "'Playfair Display', serif", fontSize: 16, fontWeight: 700, margin: "0 0 18px", display: "flex", alignItems: "center", gap: 8, color: "#1A2A4A" },
  itemRow:    { display: "flex", alignItems: "flex-start", gap: 12 },
  itemImg:    { width: 64, height: 72, borderRadius: 8, overflow: "hidden", background: "#f3f4f6", border: "1px solid #e5e7eb", flexShrink: 0 },
  itemName:   { margin: "0 0 4px", fontWeight: 600, fontSize: 14, color: "#1A2A4A", lineHeight: 1.3 },
  itemMeta:   { margin: 0, fontSize: 12, color: "#9ca3af" },
  itemPrice:  { fontWeight: 700, fontSize: 14, color: "#1A2A4A", whiteSpace: "nowrap" },
  divider:    { height: 1, background: "#f3f4f6", margin: "16px 0" },
  totals:     { display: "flex", flexDirection: "column", gap: 4 },

  addrName:   { margin: "0 0 6px", fontWeight: 700, fontSize: 15, color: "#1A2A4A" },
  addrLine:   { margin: "0 0 4px", fontSize: 14, color: "#4b5563" },
  addrPhone:  { display: "flex", alignItems: "center", gap: 6, fontSize: 14, color: "#374151", marginTop: 8 },

  payStatus:  { display: "flex", alignItems: "center", gap: 10, padding: "10px 14px", borderRadius: 8, border: "1px solid" },
  payStatusDot: { width: 10, height: 10, borderRadius: "50%", flexShrink: 0 },

  helpCard:    { background: "#f8fafc", borderRadius: 14, border: "1.5px solid #e5e7eb", padding: "20px 22px", display: "flex", flexDirection: "column", gap: 10, alignItems: "flex-start" },
  helpTitle:   { margin: 0, fontWeight: 700, fontSize: 14, color: "#1A2A4A" },
  whatsappBtn: { display: "inline-flex", alignItems: "center", gap: 6, padding: "10px 18px", background: "#25D366", color: "#fff", borderRadius: 8, fontWeight: 700, fontSize: 13, textDecoration: "none" },
  trackLink:   { fontSize: 13, fontWeight: 600, color: "#1565C0", textDecoration: "none" },

  actions:    { display: "flex", gap: 16, justifyContent: "center", flexWrap: "wrap" },
  shopBtn:    { display: "inline-block", padding: "14px 32px", background: "#1565C0", color: "#fff", borderRadius: 10, fontWeight: 700, fontSize: 15, textDecoration: "none" },
  homeBtn:    { display: "inline-block", padding: "14px 32px", background: "#fff", color: "#1A2A4A", borderRadius: 10, fontWeight: 700, fontSize: 15, textDecoration: "none", border: "1.5px solid #e5e7eb" },
};
