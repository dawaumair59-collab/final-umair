import { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import {
  CreditCard, Truck, ShieldCheck, ChevronDown,
  AlertCircle, Loader2, Check,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { toast } from "@/hooks/use-toast";

const API_BASE = import.meta.env.VITE_API_URL ?? "/api";

declare global {
  interface Window {
    Razorpay: new (options: RazorpayOptions) => { open(): void };
  }
}

interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  prefill: { name: string; contact: string; email?: string };
  theme: { color: string };
  handler: (resp: { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string }) => void;
  modal: { ondismiss: () => void };
}

type PaymentMethod = "razorpay" | "cod";

interface Address {
  name:     string;
  phone:    string;
  address:  string;
  city:     string;
  state:    string;
  pincode:  string;
}

const INDIA_STATES = [
  "Andhra Pradesh","Arunachal Pradesh","Assam","Bihar","Chhattisgarh",
  "Goa","Gujarat","Haryana","Himachal Pradesh","Jharkhand","Karnataka",
  "Kerala","Madhya Pradesh","Maharashtra","Manipur","Meghalaya","Mizoram",
  "Nagaland","Odisha","Punjab","Rajasthan","Sikkim","Tamil Nadu","Telangana",
  "Tripura","Uttar Pradesh","Uttarakhand","West Bengal",
  "Delhi","Jammu & Kashmir","Ladakh","Puducherry","Chandigarh",
];

function loadRazorpayScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (typeof window !== "undefined" && window.Razorpay) { resolve(); return; }
    const script  = document.createElement("script");
    script.src    = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload  = () => resolve();
    script.onerror = () => reject(new Error("Razorpay SDK failed to load."));
    document.body.appendChild(script);
  });
}

export default function Checkout() {
  const [, navigate]       = useLocation();
  const { items, summary, promoCode, promoResult, clearCart } = useCart();

  const [addr, setAddr]   = useState<Address>({ name: "", phone: "", address: "", city: "", state: "", pincode: "" });
  const [payment, setPayment] = useState<PaymentMethod>("razorpay");
  const [loading, setLoading] = useState(false);
  const [errors,  setErrors]  = useState<Partial<Address>>({});
  const [stateOpen, setStateOpen] = useState(false);

  // Guard: redirect to cart if empty
  useEffect(() => {
    if (items.length === 0) navigate("/cart");
  }, [items.length, navigate]);

  function field(key: keyof Address, value: string) {
    setAddr((p) => ({ ...p, [key]: value }));
    if (errors[key]) setErrors((p) => ({ ...p, [key]: undefined }));
  }

  function validate(): boolean {
    const e: Partial<Address> = {};
    if (!addr.name.trim())                        e.name    = "Full name is required";
    if (!/^[6-9]\d{9}$/.test(addr.phone.trim()))  e.phone   = "Enter a valid 10-digit mobile number";
    if (!addr.address.trim())                     e.address = "Address is required";
    if (!addr.city.trim())                        e.city    = "City is required";
    if (!addr.state)                              e.state   = "Please select your state";
    if (!/^\d{6}$/.test(addr.pincode.trim()))     e.pincode = "Enter a valid 6-digit pincode";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handlePlaceOrder() {
    if (!validate()) {
      toast({ title: "Please fix the errors above", variant: "destructive" });
      return;
    }
    setLoading(true);

    const orderPayload = {
      items: items.map((i) => ({ productId: i.productId, name: i.name, price: i.price, size: i.size, quantity: i.quantity, image: i.image })),
      shippingAddress: addr,
      paymentMethod:   payment,
      promoCode:       promoResult?.valid ? promoCode : undefined,
      subtotal:        summary.subtotal,
      discountAmount:  summary.discountAmount,
      shippingCharge:  summary.shipping,
      totalAmount:     summary.total,
    };

    try {
      if (payment === "cod") {
        // ── COD flow ──
        const res  = await fetch(`${API_BASE}/orders/place`, {
          method:  "POST",
          headers: { "Content-Type": "application/json" },
          body:    JSON.stringify({ ...orderPayload, paymentMethod: "cod" }),
        });
        const data = await res.json();
        if (!res.ok || !data.success) throw new Error(data.message ?? "Order failed");

        clearCart();
        sessionStorage.setItem("prw-order", JSON.stringify({ orderId: data.orderId, ...orderPayload }));
        navigate(`/order-confirmation/${data.orderId}`);

      } else {
        // ── Razorpay flow — Step 1: create Razorpay order ──
        const createRes = await fetch(`${API_BASE}/orders/create-razorpay-order`, {
          method:  "POST",
          headers: { "Content-Type": "application/json" },
          body:    JSON.stringify({ amount: summary.total }),
        });
        const createData = await createRes.json();
        if (!createRes.ok || !createData.success) throw new Error(createData.message ?? "Could not initiate payment");

        // ── Step 2: load Razorpay SDK & open popup ──
        await loadRazorpayScript();

        const options: RazorpayOptions = {
          key:         createData.keyId,
          amount:      createData.amount,
          currency:    "INR",
          name:        "Prince Rainwear",
          description: `Order payment — ${items.length} item(s)`,
          order_id:    createData.razorpayOrderId,
          prefill:     { name: addr.name, contact: addr.phone },
          theme:       { color: "#1565C0" },
          handler: async (resp) => {
            // ── Step 3: verify payment & place order ──
            try {
              const verifyRes = await fetch(`${API_BASE}/orders/verify-payment`, {
                method:  "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  ...orderPayload,
                  razorpayOrderId:   resp.razorpay_order_id,
                  razorpayPaymentId: resp.razorpay_payment_id,
                  razorpaySignature: resp.razorpay_signature,
                }),
              });
              const verifyData = await verifyRes.json();
              if (!verifyRes.ok || !verifyData.success) throw new Error(verifyData.message ?? "Payment verification failed");

              clearCart();
              sessionStorage.setItem("prw-order", JSON.stringify({ orderId: verifyData.orderId, ...orderPayload }));
              navigate(`/order-confirmation/${verifyData.orderId}`);
            } catch (err: unknown) {
              const msg = err instanceof Error ? err.message : "Unknown error";
              toast({ title: "Payment verification failed", description: msg, variant: "destructive" });
            }
          },
          modal: {
            ondismiss: () => {
              setLoading(false);
              toast({ title: "Payment cancelled", description: "Your order was not placed." });
            },
          },
        };

        new window.Razorpay(options).open();
        // Don't setLoading(false) here — the modal is still open
        return;
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Something went wrong";
      toast({ title: "Order failed", description: msg, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }

  const discounted = promoResult?.valid && summary.discountAmount > 0;

  return (
    <div style={s.page}>
      {/* ── Top bar ── */}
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
                <span style={{ ...s.step, ...(i === 1 ? s.stepActive : {}) }}>{step}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div style={s.body}>
        {/* ══ Left: Form ══ */}
        <div style={s.formCol}>
          {/* Shipping Address */}
          <section style={s.section}>
            <h2 style={s.sectionTitle}>
              <span style={s.stepNum}>1</span> Shipping Address
            </h2>

            <div style={s.fieldGrid}>
              <Field label="Full Name *"    error={errors.name}    span={2}>
                <input style={fi(errors.name)} placeholder="Rajesh Kumar" value={addr.name}    onChange={(e) => field("name", e.target.value)} />
              </Field>
              <Field label="Mobile Number *" error={errors.phone}   span={2}>
                <input style={fi(errors.phone)} placeholder="9876543210" value={addr.phone}   onChange={(e) => field("phone", e.target.value.replace(/\D/g, "").slice(0, 10))} inputMode="numeric" />
              </Field>
              <Field label="Address *" error={errors.address} span={4}>
                <textarea style={{ ...fi(errors.address), resize: "vertical", minHeight: 80 }} placeholder="House No., Street, Locality" value={addr.address} onChange={(e) => field("address", e.target.value)} />
              </Field>
              <Field label="City *" error={errors.city} span={2}>
                <input style={fi(errors.city)} placeholder="Mumbai" value={addr.city} onChange={(e) => field("city", e.target.value)} />
              </Field>
              <Field label="State *" error={errors.state} span={2}>
                <div style={{ position: "relative" }}>
                  <button
                    type="button"
                    onClick={() => setStateOpen((v) => !v)}
                    style={{ ...fi(errors.state), display: "flex", justifyContent: "space-between", alignItems: "center", cursor: "pointer", background: "#fff", width: "100%", textAlign: "left", color: addr.state ? "#1A2A4A" : "#9ca3af" }}
                  >
                    {addr.state || "Select state"}
                    <ChevronDown size={16} style={{ color: "#9ca3af", flexShrink: 0 }} />
                  </button>
                  {stateOpen && (
                    <div style={s.stateMenu}>
                      {INDIA_STATES.map((st) => (
                        <button key={st} type="button"
                          onClick={() => { field("state", st); setStateOpen(false); }}
                          style={{ ...s.stateOption, fontWeight: addr.state === st ? 700 : 400, color: addr.state === st ? "#1565C0" : "#374151" }}
                        >{st}</button>
                      ))}
                    </div>
                  )}
                </div>
              </Field>
              <Field label="Pincode *" error={errors.pincode} span={2}>
                <input style={fi(errors.pincode)} placeholder="400001" value={addr.pincode} onChange={(e) => field("pincode", e.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" />
              </Field>
            </div>
          </section>

          {/* Payment Method */}
          <section style={s.section}>
            <h2 style={s.sectionTitle}>
              <span style={s.stepNum}>2</span> Payment Method
            </h2>

            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {/* Razorpay */}
              <label style={{ ...s.payOption, borderColor: payment === "razorpay" ? "#1565C0" : "#e5e7eb", background: payment === "razorpay" ? "#EFF6FF" : "#fff" }}>
                <input type="radio" name="payment" value="razorpay" checked={payment === "razorpay"} onChange={() => setPayment("razorpay")} style={{ display: "none" }} />
                <div style={{ ...s.radioCircle, borderColor: payment === "razorpay" ? "#1565C0" : "#d1d5db" }}>
                  {payment === "razorpay" && <div style={s.radioDot} />}
                </div>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <CreditCard size={18} color="#1565C0" />
                    <span style={s.payLabel}>Pay Online via Razorpay</span>
                  </div>
                  <p style={s.paySubLabel}>Credit/Debit Card, UPI, Net Banking, Wallets</p>
                  <div style={s.payBadges}>
                    {["Visa", "Mastercard", "UPI", "PhonePe", "GPay", "Paytm"].map((b) => (
                      <span key={b} style={s.payBadge}>{b}</span>
                    ))}
                  </div>
                </div>
              </label>

              {/* COD */}
              <label style={{ ...s.payOption, borderColor: payment === "cod" ? "#1565C0" : "#e5e7eb", background: payment === "cod" ? "#EFF6FF" : "#fff" }}>
                <input type="radio" name="payment" value="cod" checked={payment === "cod"} onChange={() => setPayment("cod")} style={{ display: "none" }} />
                <div style={{ ...s.radioCircle, borderColor: payment === "cod" ? "#1565C0" : "#d1d5db" }}>
                  {payment === "cod" && <div style={s.radioDot} />}
                </div>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <Truck size={18} color="#059669" />
                    <span style={s.payLabel}>Cash on Delivery (COD)</span>
                  </div>
                  <p style={s.paySubLabel}>Pay when your order arrives at your doorstep</p>
                  {payment === "cod" && (
                    <div style={s.codNote}>
                      <AlertCircle size={13} style={{ flexShrink: 0 }} />
                      COD is available for orders up to ₹10,000. An extra ₹30 handling fee may apply.
                    </div>
                  )}
                </div>
              </label>
            </div>
          </section>

          {/* Trust badges */}
          <div style={s.trustRow}>
            <div style={s.trustItem}><ShieldCheck size={16} color="#7c3aed" /><span>100% secure payments</span></div>
            <div style={s.trustItem}><Check size={16} color="#059669" /><span>SSL encrypted checkout</span></div>
            <div style={s.trustItem}><Truck size={16} color="#1565C0" /><span>Pan-India delivery</span></div>
          </div>
        </div>

        {/* ══ Right: Order Summary ══ */}
        <aside style={s.summaryCol}>
          <div style={s.summaryCard}>
            <h3 style={s.summaryTitle}>Order Summary</h3>

            {/* Items */}
            <div style={s.summaryItems}>
              {items.map((item) => (
                <div key={`${item.productId}-${item.size}`} style={s.summaryItem}>
                  <div style={s.summaryItemImg}>
                    <img src={item.image || `https://placehold.co/56x64/A8D8EA/1A2A4A?text=☂`} alt={item.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    <span style={s.qtyBubble}>{item.quantity}</span>
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={s.summaryItemName}>{item.name}</p>
                    <p style={s.summaryItemMeta}>Size: {item.size}</p>
                  </div>
                  <span style={s.summaryItemPrice}>₹{(item.price * item.quantity).toLocaleString("en-IN")}</span>
                </div>
              ))}
            </div>

            <div style={s.divider} />

            {/* Totals */}
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div style={s.totRow}>
                <span>Subtotal</span>
                <span>₹{summary.subtotal.toLocaleString("en-IN")}</span>
              </div>
              {discounted && (
                <div style={{ ...s.totRow, color: "#059669" }}>
                  <span>Promo ({promoCode})</span>
                  <span>−₹{summary.discountAmount.toLocaleString("en-IN")}</span>
                </div>
              )}
              <div style={s.totRow}>
                <span>Shipping</span>
                <span style={summary.shipping === 0 ? { color: "#059669", fontWeight: 600 } : {}}>
                  {summary.shipping === 0 ? "FREE" : `₹${summary.shipping}`}
                </span>
              </div>
              {payment === "cod" && (
                <div style={s.totRow}>
                  <span>COD Handling</span>
                  <span>₹30</span>
                </div>
              )}
            </div>

            <div style={s.divider} />

            <div style={s.grandTotal}>
              <span>Total</span>
              <span>₹{(summary.total + (payment === "cod" ? 30 : 0)).toLocaleString("en-IN")}</span>
            </div>
            {discounted && (
              <p style={s.savingNote}>🎉 Saving ₹{summary.discountAmount.toLocaleString("en-IN")} with promo!</p>
            )}

            <button onClick={handlePlaceOrder} disabled={loading} style={{ ...s.placeBtn, opacity: loading ? 0.8 : 1 }}>
              {loading ? (
                <><Loader2 size={18} style={{ animation: "spin 1s linear infinite", marginRight: 8 }} /> Processing…</>
              ) : payment === "razorpay" ? (
                <><CreditCard size={18} style={{ marginRight: 8 }} /> Pay ₹{summary.total.toLocaleString("en-IN")}</>
              ) : (
                <><Truck size={18} style={{ marginRight: 8 }} /> Place Order (COD)</>
              )}
            </button>

            <p style={s.secureNote}>
              🔒 By placing this order you agree to our{" "}
              <Link href="#" style={{ color: "#1565C0" }}>Terms & Conditions</Link>
            </p>
          </div>
        </aside>
      </div>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

// ─── Helper components ────────────────────────────────────────────────────────

function Field({ label, error, span, children }: { label: string; error?: string; span?: number; children: React.ReactNode }) {
  return (
    <div style={{ gridColumn: `span ${span ?? 2}` }}>
      <label style={{ display: "block", fontSize: 13, fontWeight: 700, color: "#374151", marginBottom: 6 }}>{label}</label>
      {children}
      {error && <p style={{ margin: "5px 0 0", fontSize: 12, color: "#b91c1c", display: "flex", alignItems: "center", gap: 4 }}><AlertCircle size={12} />{error}</p>}
    </div>
  );
}

// Field input style — red border on error
function fi(error?: string): React.CSSProperties {
  return {
    width: "100%", padding: "11px 14px",
    border: `1.5px solid ${error ? "#fca5a5" : "#d1d5db"}`,
    borderRadius: 8, fontSize: 14, outline: "none", fontFamily: "'DM Sans', sans-serif",
    color: "#1A2A4A", background: error ? "#fef2f2" : "#fff", boxSizing: "border-box",
    transition: "border-color .2s",
  };
}

// ─── Styles ──────────────────────────────────────────────────────────────────

const s: Record<string, React.CSSProperties> = {
  page: { fontFamily: "'DM Sans', sans-serif", minHeight: "100vh", background: "#f8fafc", color: "#1A2A4A" },

  topbar:      { background: "#1A2A4A", padding: "0 24px" },
  topbarInner: { maxWidth: 1200, margin: "0 auto", height: 60, display: "flex", alignItems: "center", justifyContent: "space-between" },
  brand:       { display: "flex", alignItems: "center", gap: 10, textDecoration: "none", color: "#fff" },
  brandText:   { fontWeight: 800, fontSize: 13, letterSpacing: "1.5px" },
  steps:       { display: "flex", alignItems: "center", gap: 8 },
  step:        { fontSize: 13, color: "rgba(255,255,255,.5)", fontWeight: 500 },
  stepActive:  { color: "#A8D8EA", fontWeight: 700 },
  stepLine:    { width: 28, height: 1, background: "rgba(255,255,255,.2)" },

  body:       { maxWidth: 1200, margin: "0 auto", padding: "32px 24px 60px", display: "grid", gridTemplateColumns: "1fr 380px", gap: 28, alignItems: "start" },
  formCol:    { display: "flex", flexDirection: "column", gap: 20 },
  section:    { background: "#fff", borderRadius: 14, border: "1.5px solid #e5e7eb", padding: "24px 28px" },
  sectionTitle: { fontFamily: "'Playfair Display', serif", fontSize: 18, fontWeight: 700, margin: "0 0 20px", display: "flex", alignItems: "center", gap: 10, color: "#1A2A4A" },
  stepNum:    { width: 28, height: 28, borderRadius: "50%", background: "#1565C0", color: "#fff", fontSize: 13, fontWeight: 800, display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0 },
  fieldGrid:  { display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16 },

  stateMenu:   { position: "absolute", top: "calc(100% + 4px)", left: 0, right: 0, background: "#fff", border: "1.5px solid #e5e7eb", borderRadius: 10, maxHeight: 220, overflowY: "auto", zIndex: 50, boxShadow: "0 8px 24px rgba(0,0,0,.1)" },
  stateOption: { display: "block", width: "100%", padding: "10px 14px", background: "none", border: "none", textAlign: "left", fontSize: 14, cursor: "pointer", fontFamily: "'DM Sans', sans-serif" },

  payOption:   { display: "flex", alignItems: "flex-start", gap: 14, padding: "18px 20px", border: "2px solid", borderRadius: 12, cursor: "pointer", transition: "all .2s" },
  radioCircle: { width: 20, height: 20, borderRadius: "50%", border: "2px solid", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, marginTop: 2, transition: "border-color .2s" },
  radioDot:    { width: 10, height: 10, borderRadius: "50%", background: "#1565C0" },
  payLabel:    { fontWeight: 700, fontSize: 15, color: "#1A2A4A" },
  paySubLabel: { fontSize: 13, color: "#6b7280", margin: "2px 0 8px" },
  payBadges:   { display: "flex", flexWrap: "wrap", gap: 6 },
  payBadge:    { fontSize: 11, padding: "2px 8px", border: "1px solid #e5e7eb", borderRadius: 4, color: "#6b7280", fontWeight: 600 },
  codNote:     { display: "flex", alignItems: "flex-start", gap: 6, fontSize: 12, color: "#92400e", background: "#fffbeb", padding: "8px 10px", borderRadius: 6, marginTop: 4 },

  trustRow:    { display: "flex", gap: 20, flexWrap: "wrap" },
  trustItem:   { display: "flex", alignItems: "center", gap: 6, fontSize: 13, color: "#374151" },

  // Summary
  summaryCol:  { position: "sticky", top: 24 },
  summaryCard: { background: "#fff", borderRadius: 14, border: "1.5px solid #e5e7eb", padding: "24px" },
  summaryTitle:{ fontFamily: "'Playfair Display', serif", fontSize: 18, fontWeight: 700, margin: "0 0 16px" },
  summaryItems:{ display: "flex", flexDirection: "column", gap: 12, marginBottom: 16 },
  summaryItem: { display: "flex", alignItems: "flex-start", gap: 12 },
  summaryItemImg: { width: 56, height: 64, borderRadius: 8, overflow: "hidden", background: "#f3f4f6", border: "1px solid #e5e7eb", flexShrink: 0, position: "relative" },
  qtyBubble:   { position: "absolute", top: -6, right: -6, background: "#1A2A4A", color: "#fff", borderRadius: "50%", width: 20, height: 20, fontSize: 11, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", border: "2px solid #fff" },
  summaryItemName: { margin: "0 0 2px", fontWeight: 600, fontSize: 13, color: "#1A2A4A", lineHeight: 1.3 },
  summaryItemMeta: { margin: 0, fontSize: 12, color: "#9ca3af" },
  summaryItemPrice: { fontWeight: 700, fontSize: 14, color: "#1A2A4A", whiteSpace: "nowrap" },
  divider:     { height: 1, background: "#f3f4f6", margin: "16px 0" },
  totRow:      { display: "flex", justifyContent: "space-between", fontSize: 14, color: "#374151" },
  grandTotal:  { display: "flex", justifyContent: "space-between", fontSize: 18, fontWeight: 800, color: "#1A2A4A", marginBottom: 6 },
  savingNote:  { fontSize: 13, color: "#059669", margin: "4px 0 16px" },
  placeBtn:    { width: "100%", padding: "16px", background: "#1565C0", color: "#fff", border: "none", borderRadius: 12, fontWeight: 700, fontSize: 16, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", marginTop: 16, fontFamily: "'DM Sans', sans-serif", transition: "background .2s" },
  secureNote:  { fontSize: 12, color: "#9ca3af", textAlign: "center", marginTop: 12 },
};
