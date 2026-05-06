import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Search, X, ChevronDown, Package, MapPin, CreditCard,
  Tag, User, Phone, Mail, Loader2, CheckCircle2, ImageIcon,
  ChevronRight,
} from "lucide-react";
import AdminLayout from "./AdminLayout";
import { useAdminAuth } from "@/context/AdminAuthContext";

const API_BASE = import.meta.env.VITE_API_URL ?? "/api";

// ─── Types ────────────────────────────────────────────────────────────────────

interface OrderItem {
  productId:   string;
  name:        string;
  image?:      string;
  size?:       string;
  quantity:    number;
  price:       number;
}

interface ShippingAddress {
  name?:      string;
  phone?:     string;
  line1?:     string;
  line2?:     string;
  city?:      string;
  state?:     string;
  pincode?:   string;
}

interface Order {
  _id:           string;
  orderId:       string;
  customerName:  string;
  customerPhone?: string;
  customerEmail?: string;
  shippingAddress?: ShippingAddress;
  items:         OrderItem[];
  totalAmount:   number;
  paymentMethod: string;
  paymentStatus?: string;
  status:        string;
  createdAt:     string;
  promoCode?:    string;
  influencer?:   { name: string; code: string };
  affiliateCode?: string;
  notes?:        string;
}

const ORDER_STATUSES = ["Placed", "Confirmed", "Shipped", "Delivered", "Cancelled"];

const STATUS_STYLE: Record<string, { bg: string; color: string }> = {
  placed:     { bg: "#eff6ff",  color: "#1e40af" },
  confirmed:  { bg: "#f5f3ff",  color: "#5b21b6" },
  shipped:    { bg: "#fff7ed",  color: "#c2410c" },
  delivered:  { bg: "#ecfdf5",  color: "#065f46" },
  cancelled:  { bg: "#fef2f2",  color: "#b91c1c" },
};

const STATUS_STEPS = ["Placed", "Confirmed", "Shipped", "Delivered"];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmt(n: number) { return `₹${n.toLocaleString("en-IN")}`; }

function fmtDate(s: string) {
  return new Date(s).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

function authHeaders(token: string | null): Record<string, string> {
  return { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) };
}

function statusKey(s: string) { return s.toLowerCase(); }

// ─── Sub-components ───────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: string }) {
  const c = STATUS_STYLE[statusKey(status)] ?? { bg: "#f3f4f6", color: "#374151" };
  return (
    <span style={{ padding: "3px 12px", borderRadius: 20, fontSize: 12, fontWeight: 700, background: c.bg, color: c.color, textTransform: "capitalize", whiteSpace: "nowrap" }}>
      {status}
    </span>
  );
}

function Skeleton({ w = "100%", h = 16 }: { w?: string | number; h?: number }) {
  return <div style={{ width: w, height: h, background: "#e5e7eb", borderRadius: 6, animation: "prw-pulse 1.4s ease-in-out infinite" }} />;
}

function InfoRow({ icon, label, value }: { icon: React.ReactNode; label: string; value?: string | null }) {
  if (!value) return null;
  return (
    <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
      <div style={{ color: "#9ca3af", flexShrink: 0, marginTop: 1 }}>{icon}</div>
      <div>
        <p style={{ margin: 0, fontSize: 11, color: "#9ca3af", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.4px" }}>{label}</p>
        <p style={{ margin: "2px 0 0", fontSize: 14, color: "#1A2A4A", fontWeight: 500 }}>{value}</p>
      </div>
    </div>
  );
}

// ─── Status Progress ──────────────────────────────────────────────────────────

function StatusProgress({ status }: { status: string }) {
  const cancelled = statusKey(status) === "cancelled";
  const current = STATUS_STEPS.findIndex((s) => s.toLowerCase() === statusKey(status));

  if (cancelled) {
    return (
      <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 0" }}>
        <span style={{ ...STATUS_STYLE.cancelled, padding: "4px 14px", borderRadius: 20, fontSize: 13, fontWeight: 700, background: STATUS_STYLE.cancelled.bg, color: STATUS_STYLE.cancelled.color }}>Order Cancelled</span>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 0, padding: "8px 0" }}>
      {STATUS_STEPS.map((step, i) => {
        const done   = i <= current;
        const active = i === current;
        return (
          <div key={step} style={{ display: "flex", alignItems: "center", flex: i < STATUS_STEPS.length - 1 ? 1 : undefined }}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
              <div style={{ width: 28, height: 28, borderRadius: "50%", background: done ? "#1565C0" : "#e5e7eb", border: `2px solid ${done ? "#1565C0" : "#e5e7eb"}`, display: "flex", alignItems: "center", justifyContent: "center", transition: "all .2s", boxShadow: active ? "0 0 0 4px rgba(21,101,192,.15)" : "none" }}>
                {done
                  ? <CheckCircle2 size={14} color="#fff" fill="#1565C0" />
                  : <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#d1d5db" }} />
                }
              </div>
              <span style={{ fontSize: 10, fontWeight: active ? 700 : 500, color: done ? "#1565C0" : "#9ca3af", whiteSpace: "nowrap" }}>{step}</span>
            </div>
            {i < STATUS_STEPS.length - 1 && (
              <div style={{ flex: 1, height: 2, background: i < current ? "#1565C0" : "#e5e7eb", margin: "0 4px", marginBottom: 16, transition: "background .3s" }} />
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─── Order Detail Panel ───────────────────────────────────────────────────────

function OrderDetail({
  order, onClose, token,
}: {
  order: Order;
  onClose: () => void;
  token: string | null;
}) {
  const qc = useQueryClient();
  const [newStatus, setNewStatus] = useState(
    ORDER_STATUSES.find((s) => s.toLowerCase() === statusKey(order.status)) ?? "Placed"
  );
  const [updating, setUpdating] = useState(false);
  const [updateMsg, setUpdateMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  async function handleUpdateStatus() {
    setUpdating(true);
    setUpdateMsg(null);
    try {
      const res = await fetch(`${API_BASE}/orders/${order._id}/status`, {
        method: "PUT",
        headers: authHeaders(token),
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) throw new Error(`Update failed (${res.status})`);
      await qc.invalidateQueries({ queryKey: ["admin-orders"] });
      setUpdateMsg({ type: "ok", text: `Status updated to "${newStatus}"` });
    } catch (e: unknown) {
      setUpdateMsg({ type: "err", text: e instanceof Error ? e.message : "Update failed" });
    } finally {
      setUpdating(false);
    }
  }

  const addr = order.shippingAddress;
  const addrStr = addr
    ? [addr.line1, addr.line2, addr.city, addr.state, addr.pincode].filter(Boolean).join(", ")
    : null;

  return (
    <div style={ds.overlay} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div style={ds.panel}>
        <style>{`@keyframes prw-slide-right{from{opacity:0;transform:translateX(40px)}to{opacity:1;transform:translateX(0)}}`}</style>

        {/* Header */}
        <div style={ds.header}>
          <div>
            <h2 style={ds.title}>Order #{order.orderId || order._id.slice(-8).toUpperCase()}</h2>
            <p style={{ margin: "4px 0 0", fontSize: 13, color: "#6b7280" }}>{fmtDate(order.createdAt)}</p>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <StatusBadge status={order.status} />
            <button onClick={onClose} style={ds.closeBtn}><X size={20} /></button>
          </div>
        </div>

        <div style={ds.body}>

          {/* Status progress */}
          <section style={ds.section}>
            <h3 style={ds.sectionTitle}><Package size={15} /> Order Progress</h3>
            <StatusProgress status={order.status} />
          </section>

          {/* Update status */}
          <section style={ds.section}>
            <h3 style={ds.sectionTitle}>Update Status</h3>
            <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
              <div style={{ position: "relative" }}>
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value)}
                  style={ds.select}
                >
                  {ORDER_STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
                <ChevronDown size={13} style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", pointerEvents: "none", color: "#9ca3af" }} />
              </div>
              <button onClick={handleUpdateStatus} disabled={updating} style={{ ...ds.updateBtn, opacity: updating ? .7 : 1 }}>
                {updating ? <><Loader2 size={14} style={{ animation: "spin 1s linear infinite" }} /> Updating…</> : "Update Status"}
              </button>
            </div>
            {updateMsg && (
              <p style={{ margin: "8px 0 0", fontSize: 13, fontWeight: 600, color: updateMsg.type === "ok" ? "#065f46" : "#b91c1c" }}>
                {updateMsg.text}
              </p>
            )}
          </section>

          {/* Customer info */}
          <section style={ds.section}>
            <h3 style={ds.sectionTitle}><User size={15} /> Customer</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <InfoRow icon={<User size={14} />}    label="Name"    value={order.customerName} />
              <InfoRow icon={<Phone size={14} />}   label="Phone"   value={order.customerPhone} />
              <InfoRow icon={<Mail size={14} />}    label="Email"   value={order.customerEmail} />
              <InfoRow icon={<MapPin size={14} />}  label="Shipping address" value={addrStr} />
              {addr?.name && addr.name !== order.customerName && (
                <InfoRow icon={<User size={14} />}  label="Recipient name" value={addr.name} />
              )}
            </div>
          </section>

          {/* Items */}
          <section style={ds.section}>
            <h3 style={ds.sectionTitle}><Package size={15} /> Items ({order.items?.length ?? 0})</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {(order.items ?? []).map((item, i) => (
                <div key={i} style={ds.itemRow}>
                  {item.image
                    ? <img src={item.image} alt={item.name} style={ds.itemImg} />
                    : <div style={{ ...ds.itemImg, background: "#f1f5f9", display: "flex", alignItems: "center", justifyContent: "center" }}><ImageIcon size={16} color="#cbd5e1" /></div>
                  }
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ margin: 0, fontSize: 14, fontWeight: 600, color: "#1A2A4A", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{item.name}</p>
                    <p style={{ margin: "3px 0 0", fontSize: 12, color: "#9ca3af" }}>
                      {item.size ? `Size: ${item.size} · ` : ""}Qty: {item.quantity}
                    </p>
                  </div>
                  <div style={{ textAlign: "right", flexShrink: 0 }}>
                    <p style={{ margin: 0, fontSize: 14, fontWeight: 700, color: "#1565C0" }}>{fmt(item.price * item.quantity)}</p>
                    <p style={{ margin: "2px 0 0", fontSize: 12, color: "#9ca3af" }}>{fmt(item.price)} each</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Payment */}
          <section style={ds.section}>
            <h3 style={ds.sectionTitle}><CreditCard size={15} /> Payment</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <div style={ds.payRow}>
                <span style={ds.payLabel}>Method</span>
                <span style={{ ...ds.payChip, background: order.paymentMethod === "cod" ? "#fffbeb" : "#eff6ff", color: order.paymentMethod === "cod" ? "#92400e" : "#1e40af" }}>
                  {order.paymentMethod?.toUpperCase()}
                </span>
              </div>
              {order.paymentStatus && (
                <div style={ds.payRow}>
                  <span style={ds.payLabel}>Payment status</span>
                  <StatusBadge status={order.paymentStatus} />
                </div>
              )}
              <div style={{ ...ds.payRow, borderTop: "1.5px solid #f1f5f9", paddingTop: 10, marginTop: 4 }}>
                <span style={{ fontWeight: 700, color: "#1A2A4A", fontSize: 15 }}>Total</span>
                <span style={{ fontWeight: 800, fontSize: 17, color: "#1565C0" }}>{fmt(order.totalAmount)}</span>
              </div>
            </div>
          </section>

          {/* Attribution */}
          {(order.promoCode || order.influencer || order.affiliateCode) && (
            <section style={ds.section}>
              <h3 style={ds.sectionTitle}><Tag size={15} /> Attribution</h3>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {order.promoCode && (
                  <InfoRow icon={<Tag size={14} />} label="Promo Code" value={order.promoCode} />
                )}
                {order.influencer && (
                  <InfoRow icon={<Tag size={14} />} label="Influencer" value={`${order.influencer.name} (${order.influencer.code})`} />
                )}
                {order.affiliateCode && !order.influencer && (
                  <InfoRow icon={<Tag size={14} />} label="Affiliate Code" value={order.affiliateCode} />
                )}
              </div>
            </section>
          )}

          {/* Notes */}
          {order.notes && (
            <section style={ds.section}>
              <h3 style={ds.sectionTitle}>Notes</h3>
              <p style={{ margin: 0, fontSize: 14, color: "#374151", background: "#f8fafc", padding: "10px 14px", borderRadius: 8, border: "1px solid #e5e7eb" }}>{order.notes}</p>
            </section>
          )}

        </div>
      </div>
    </div>
  );
}

// ─── Main Component ────────────────────────────────────────────────────────────

export default function AdminOrders() {
  const { token } = useAdminAuth();

  const [search,    setSearch]    = useState("");
  const [statusTab, setStatusTab] = useState("All");
  const [selected,  setSelected]  = useState<Order | null>(null);

  const { data, isLoading } = useQuery<Order[]>({
    queryKey: ["admin-orders"],
    queryFn: async () => {
      const res = await fetch(`${API_BASE}/orders?limit=200`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error("Failed to load orders");
      const d = await res.json();
      return Array.isArray(d) ? d : (d.orders ?? d.data ?? []);
    },
    enabled:         !!token,
    staleTime:       30_000,
    placeholderData: [],
  });

  const orders = (data ?? []).filter((o) => {
    const q = search.toLowerCase();
    const matchSearch = !q
      || (o.orderId ?? "").toLowerCase().includes(q)
      || (o.customerName ?? "").toLowerCase().includes(q)
      || (o.customerPhone ?? "").toLowerCase().includes(q);
    const matchStatus = statusTab === "All" || statusKey(o.status) === statusTab.toLowerCase();
    return matchSearch && matchStatus;
  });

  const TAB_COUNTS: Record<string, number> = { All: (data ?? []).length };
  ["Placed", "Confirmed", "Shipped", "Delivered", "Cancelled"].forEach((s) => {
    TAB_COUNTS[s] = (data ?? []).filter((o) => statusKey(o.status) === s.toLowerCase()).length;
  });

  return (
    <AdminLayout title="Orders">
      <style>{`@keyframes prw-pulse{0%,100%{opacity:1}50%{opacity:.45}}@keyframes spin{to{transform:rotate(360deg)}}@keyframes prw-slide-right{from{opacity:0;transform:translateX(40px)}to{opacity:1;transform:translateX(0)}}`}</style>

      {/* ── Toolbar ── */}
      <div style={os.toolbar}>
        <div style={os.searchWrap}>
          <Search size={15} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "#9ca3af", pointerEvents: "none" }} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Order ID, customer name or phone…"
            style={os.searchInput}
          />
          {search && (
            <button onClick={() => setSearch("")} style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "#9ca3af", padding: 2, display: "flex" }}>
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      {/* ── Status tabs ── */}
      <div style={os.tabs}>
        {["All", "Placed", "Confirmed", "Shipped", "Delivered", "Cancelled"].map((tab) => (
          <button
            key={tab}
            onClick={() => setStatusTab(tab)}
            style={{ ...os.tab, ...(statusTab === tab ? os.tabActive : {}) }}
          >
            {tab}
            <span style={{ ...os.tabBadge, background: statusTab === tab ? "#1565C0" : "#e5e7eb", color: statusTab === tab ? "#fff" : "#6b7280" }}>
              {TAB_COUNTS[tab] ?? 0}
            </span>
          </button>
        ))}
      </div>

      {/* ── Count ── */}
      <p style={{ margin: "0 0 14px", fontSize: 13, color: "#9ca3af" }}>
        {isLoading ? "Loading…" : `${orders.length} order${orders.length !== 1 ? "s" : ""}`}
      </p>

      {/* ── Table ── */}
      <div style={os.card}>
        <div style={{ overflowX: "auto" }}>
          <table style={os.table}>
            <thead>
              <tr>
                {["Order ID", "Customer", "Items", "Total", "Payment", "Status", "Date", ""].map((h) => (
                  <th key={h} style={os.th}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isLoading
                ? Array.from({ length: 8 }, (_, i) => (
                    <tr key={i}>
                      {Array.from({ length: 8 }, (_, j) => <td key={j} style={os.td}><Skeleton h={15} /></td>)}
                    </tr>
                  ))
                : orders.length === 0
                ? (
                    <tr>
                      <td colSpan={8} style={{ padding: "60px 20px", textAlign: "center" }}>
                        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10, color: "#9ca3af" }}>
                          <Package size={40} strokeWidth={1.2} />
                          <p style={{ margin: 0, fontSize: 15, fontWeight: 600 }}>No orders found</p>
                          <p style={{ margin: 0, fontSize: 13 }}>Try changing the filter or search query.</p>
                        </div>
                      </td>
                    </tr>
                  )
                : orders.map((o, i) => (
                    <tr
                      key={o._id}
                      style={{ background: i % 2 === 0 ? "#fff" : "#f8fafc", cursor: "pointer", transition: "background .12s" }}
                      onClick={() => setSelected(o)}
                    >
                      <td style={os.td}>
                        <span style={os.orderId}>{o.orderId || o._id.slice(-8).toUpperCase()}</span>
                      </td>
                      <td style={os.td}>
                        <div>
                          <p style={{ margin: 0, fontWeight: 600, fontSize: 14, color: "#1A2A4A" }}>{o.customerName}</p>
                          {o.customerPhone && <p style={{ margin: "2px 0 0", fontSize: 12, color: "#9ca3af" }}>{o.customerPhone}</p>}
                        </div>
                      </td>
                      <td style={{ ...os.td, textAlign: "center" }}>
                        <span style={{ fontSize: 14, fontWeight: 700, color: "#374151" }}>{o.items?.length ?? 0}</span>
                      </td>
                      <td style={os.td}>
                        <span style={{ fontWeight: 700, fontSize: 14, color: "#1565C0" }}>{fmt(o.totalAmount)}</span>
                      </td>
                      <td style={os.td}>
                        <span style={{ fontSize: 11, fontWeight: 700, padding: "3px 9px", borderRadius: 6, background: o.paymentMethod === "cod" ? "#fffbeb" : "#eff6ff", color: o.paymentMethod === "cod" ? "#92400e" : "#1e40af" }}>
                          {o.paymentMethod?.toUpperCase()}
                        </span>
                      </td>
                      <td style={os.td}><StatusBadge status={o.status} /></td>
                      <td style={{ ...os.td, color: "#6b7280", fontSize: 13, whiteSpace: "nowrap" }}>{fmtDate(o.createdAt)}</td>
                      <td style={{ ...os.td, color: "#9ca3af" }}>
                        <ChevronRight size={16} />
                      </td>
                    </tr>
                  ))
              }
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Detail panel ── */}
      {selected && (
        <OrderDetail
          order={selected}
          onClose={() => setSelected(null)}
          token={token}
        />
      )}
    </AdminLayout>
  );
}

// ─── Styles ────────────────────────────────────────────────────────────────────

const os: Record<string, React.CSSProperties> = {
  toolbar:     { display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center", marginBottom: 14 },
  searchWrap:  { position: "relative", flex: 1, minWidth: 260 },
  searchInput: { width: "100%", paddingLeft: 36, paddingRight: 32, height: 40, border: "1.5px solid #e2e8f0", borderRadius: 10, fontSize: 14, outline: "none", fontFamily: "inherit", background: "#fff", boxSizing: "border-box" },

  tabs:      { display: "flex", gap: 4, flexWrap: "wrap", marginBottom: 16, background: "#f1f5f9", borderRadius: 12, padding: 4 },
  tab:       { display: "flex", alignItems: "center", gap: 6, padding: "7px 14px", borderRadius: 9, border: "none", background: "transparent", fontSize: 13, fontWeight: 600, cursor: "pointer", color: "#6b7280", fontFamily: "inherit", transition: "all .15s" },
  tabActive: { background: "#fff", color: "#1565C0", boxShadow: "0 1px 4px rgba(0,0,0,.08)" },
  tabBadge:  { fontSize: 11, fontWeight: 700, padding: "1px 7px", borderRadius: 10, transition: "all .15s" },

  card:      { background: "#fff", borderRadius: 14, border: "1.5px solid #e5e7eb", overflow: "hidden" },
  table:     { width: "100%", borderCollapse: "collapse", minWidth: 760 },
  th:        { padding: "12px 16px", textAlign: "left", fontSize: 11, fontWeight: 700, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.5px", background: "#f8fafc", borderBottom: "2px solid #e5e7eb", whiteSpace: "nowrap" },
  td:        { padding: "13px 16px", fontSize: 14, color: "#374151", verticalAlign: "middle", borderBottom: "1px solid #f1f5f9" },
  orderId:   { fontFamily: "monospace", fontSize: 13, fontWeight: 700, color: "#1A2A4A", background: "#f8fafc", padding: "3px 8px", borderRadius: 6, border: "1px solid #e5e7eb" },
};

const ds: Record<string, React.CSSProperties> = {
  overlay:    { position: "fixed", inset: 0, background: "rgba(15,23,42,.5)", zIndex: 200, display: "flex", justifyContent: "flex-end", backdropFilter: "blur(2px)" },
  panel:      { width: "100%", maxWidth: 520, background: "#fff", height: "100%", display: "flex", flexDirection: "column", boxShadow: "-8px 0 40px rgba(0,0,0,.15)", animation: "prw-slide-right .22s ease" },
  header:     { padding: "20px 24px 16px", borderBottom: "1.5px solid #e5e7eb", display: "flex", alignItems: "flex-start", justifyContent: "space-between", flexShrink: 0 },
  title:      { margin: 0, fontFamily: "'Playfair Display',serif", fontSize: 19, fontWeight: 700, color: "#1A2A4A" },
  closeBtn:   { background: "none", border: "none", cursor: "pointer", color: "#9ca3af", padding: 4, display: "flex" },
  body:       { flex: 1, overflowY: "auto", padding: "4px 0 32px" },

  section:     { padding: "16px 24px", borderBottom: "1px solid #f1f5f9" },
  sectionTitle:{ margin: "0 0 12px", fontSize: 13, fontWeight: 700, color: "#374151", textTransform: "uppercase", letterSpacing: "0.5px", display: "flex", alignItems: "center", gap: 6 },

  select:    { appearance: "none", paddingLeft: 14, paddingRight: 34, height: 38, border: "1.5px solid #e2e8f0", borderRadius: 8, fontSize: 14, outline: "none", fontFamily: "inherit", background: "#fff", cursor: "pointer", minWidth: 160 },
  updateBtn: { padding: "0 18px", height: 38, background: "#1565C0", color: "#fff", border: "none", borderRadius: 8, fontSize: 14, fontWeight: 700, cursor: "pointer", fontFamily: "inherit", display: "flex", alignItems: "center", gap: 6 },

  itemRow:  { display: "flex", gap: 12, alignItems: "center", padding: "10px 0", borderBottom: "1px solid #f8fafc" },
  itemImg:  { width: 52, height: 52, objectFit: "cover" as const, borderRadius: 8, border: "1.5px solid #e5e7eb", flexShrink: 0 },

  payRow:   { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "4px 0" },
  payLabel: { fontSize: 14, color: "#6b7280" },
  payChip:  { fontSize: 11, fontWeight: 700, padding: "3px 9px", borderRadius: 6 },
};
