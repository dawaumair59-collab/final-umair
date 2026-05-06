import { useQuery } from "@tanstack/react-query";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer,
} from "recharts";
import {
  ShoppingCart, TrendingUp, Package, IndianRupee,
  Clock, Award, ArrowUpRight,
} from "lucide-react";
import AdminLayout from "./AdminLayout";
import { useAdminAuth } from "@/context/AdminAuthContext";

const API_BASE = import.meta.env.VITE_API_URL ?? "/api";

// ─── Types ────────────────────────────────────────────────────────────────────

interface Stats {
  todayOrders:    number;
  todayRevenue:   number;
  totalOrders:    number;
  totalRevenue:   number;
  pendingOrders:  number;
  topProducts:    { name: string; sold: number; revenue: number }[];
  recentOrders:   RecentOrder[];
  weeklyRevenue:  { date: string; revenue: number }[];
}

interface RecentOrder {
  _id:         string;
  orderId:     string;
  customerName: string;
  totalAmount: number;
  status:      string;
  createdAt:   string;
  paymentMethod: string;
}

// ─── Status badge ─────────────────────────────────────────────────────────────

const STATUS_COLORS: Record<string, { bg: string; color: string }> = {
  pending:    { bg: "#fffbeb", color: "#92400e" },
  processing: { bg: "#EFF6FF", color: "#1e40af" },
  shipped:    { bg: "#f5f3ff", color: "#5b21b6" },
  delivered:  { bg: "#ECFDF5", color: "#065f46" },
  cancelled:  { bg: "#fef2f2", color: "#b91c1c" },
};

function StatusBadge({ status }: { status: string }) {
  const c = STATUS_COLORS[status.toLowerCase()] ?? { bg: "#f3f4f6", color: "#374151" };
  return (
    <span style={{ padding: "3px 10px", borderRadius: 20, fontSize: 12, fontWeight: 700, background: c.bg, color: c.color, textTransform: "capitalize", whiteSpace: "nowrap" }}>
      {status}
    </span>
  );
}

// ─── Stat card ────────────────────────────────────────────────────────────────

function StatCard({ label, value, icon, sub, color, prefix }: {
  label: string; value: number | string; icon: React.ReactNode;
  sub?: string; color: string; prefix?: string;
}) {
  return (
    <div style={cs.statCard}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 }}>
        <div style={{ ...cs.statIcon, background: `${color}18` }}>
          {icon}
        </div>
        <ArrowUpRight size={16} color="#9ca3af" />
      </div>
      <p style={cs.statLabel}>{label}</p>
      <p style={cs.statValue}>{prefix ?? ""}{typeof value === "number" ? value.toLocaleString("en-IN") : value}</p>
      {sub && <p style={cs.statSub}>{sub}</p>}
    </div>
  );
}

// ─── Custom tooltip for chart ─────────────────────────────────────────────────

function ChartTooltip({ active, payload, label }: { active?: boolean; payload?: { value: number }[]; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: "#fff", border: "1.5px solid #e5e7eb", borderRadius: 10, padding: "10px 14px", boxShadow: "0 4px 14px rgba(0,0,0,.1)" }}>
      <p style={{ margin: "0 0 4px", fontSize: 12, color: "#6b7280", fontWeight: 600 }}>{label}</p>
      <p style={{ margin: 0, fontSize: 15, fontWeight: 800, color: "#1565C0" }}>₹{payload[0].value.toLocaleString("en-IN")}</p>
    </div>
  );
}

// ─── Skeleton loader ──────────────────────────────────────────────────────────

function Skeleton({ w = "100%", h = 20 }: { w?: string | number; h?: number }) {
  return <div style={{ width: w, height: h, background: "#e5e7eb", borderRadius: 6, animation: "prw-pulse 1.4s ease-in-out infinite" }} />;
}

// ─── Mock fallback data ───────────────────────────────────────────────────────

const MOCK_STATS: Stats = {
  todayOrders:   12,
  todayRevenue:  18450,
  totalOrders:   843,
  totalRevenue:  1284600,
  pendingOrders: 34,
  topProducts: [
    { name: "Premium Raincoat XL",   sold: 210, revenue: 420000 },
    { name: "Kids Umbrella Set",      sold: 178, revenue: 267000 },
    { name: "Waterproof Jacket Pro",  sold: 145, revenue: 362500 },
    { name: "Rain Poncho Lite",       sold: 134, revenue: 201000 },
    { name: "Storm Shield Overalls",  sold: 121, revenue: 363000 },
  ],
  recentOrders: Array.from({ length: 10 }, (_, i) => ({
    _id: `ord_${i}`,
    orderId: `PRW${100000 + i}`,
    customerName: ["Priya Sharma", "Arjun Mehta", "Deepika R", "Rahul K", "Sunita P", "Vikram S", "Anjali G", "Rohit N", "Kavya M", "Suresh B"][i],
    totalAmount: [2499, 1299, 3999, 899, 5499, 1799, 2999, 749, 4299, 1599][i],
    status: ["pending", "processing", "shipped", "delivered", "pending", "cancelled", "delivered", "processing", "shipped", "delivered"][i],
    paymentMethod: i % 3 === 0 ? "cod" : "razorpay",
    createdAt: new Date(Date.now() - i * 3_600_000).toISOString(),
  })),
  weeklyRevenue: Array.from({ length: 7 }, (_, i) => {
    const d = new Date(Date.now() - (6 - i) * 86_400_000);
    return {
      date:    d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric" }),
      revenue: Math.floor(8000 + Math.random() * 22000),
    };
  }),
};

// ─── Main component ───────────────────────────────────────────────────────────

export default function AdminDashboard() {
  const { token } = useAdminAuth();

  const { data, isLoading } = useQuery<Stats>({
    queryKey: ["admin-stats"],
    queryFn: async () => {
      const res = await fetch(`${API_BASE}/admin/stats`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Stats fetch failed");
      const d = await res.json();
      return d.stats ?? d;
    },
    enabled:         !!token,
    retry:           false,
    staleTime:       60_000,
    placeholderData: MOCK_STATS,
  });

  const stats = data ?? MOCK_STATS;

  return (
    <AdminLayout title="Dashboard">
      <style>{`@keyframes prw-pulse{0%,100%{opacity:1}50%{opacity:.45}}`}</style>

      {/* ── Stat cards ── */}
      <div style={cs.statGrid}>
        <StatCard label="Today's Orders"    value={stats.todayOrders}   icon={<ShoppingCart size={20} color="#1565C0" />}  color="#1565C0" />
        <StatCard label="Today's Revenue"   value={stats.todayRevenue}  icon={<IndianRupee  size={20} color="#059669" />}  color="#059669" prefix="₹" />
        <StatCard label="Total Orders"      value={stats.totalOrders}   icon={<Package      size={20} color="#7c3aed" />}  color="#7c3aed" />
        <StatCard label="Total Revenue"     value={stats.totalRevenue}  icon={<TrendingUp   size={20} color="#0891b2" />}  color="#0891b2" prefix="₹" />
        <StatCard label="Pending Orders"    value={stats.pendingOrders} icon={<Clock        size={20} color="#d97706" />}  color="#d97706" sub="Needs attention" />
        <StatCard label="Products Tracked"  value={stats.topProducts?.length ?? 0} icon={<Award size={20} color="#be185d" />} color="#be185d" sub="Top sellers" />
      </div>

      <div style={cs.twoCol}>
        {/* ── Revenue bar chart ── */}
        <div style={cs.card}>
          <div style={cs.cardHead}>
            <h3 style={cs.cardTitle}>Revenue — Last 7 Days</h3>
          </div>
          {isLoading ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 10, padding: "16px 0" }}>
              {[80, 60, 90, 70, 85, 65, 75].map((h, i) => <Skeleton key={i} h={h} />)}
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={stats.weeklyRevenue} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barSize={28}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 12, fill: "#9ca3af" }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 11, fill: "#9ca3af" }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`}
                />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: "#f1f5f9", radius: 6 }} />
                <Bar dataKey="revenue" fill="#1565C0" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* ── Top 5 products ── */}
        <div style={cs.card}>
          <div style={cs.cardHead}>
            <h3 style={cs.cardTitle}>Top 5 Products</h3>
          </div>
          {isLoading ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {Array.from({ length: 5 }, (_, i) => <Skeleton key={i} h={48} />)}
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
              {stats.topProducts?.map((p, i) => (
                <div key={p.name} style={cs.topProdRow}>
                  <span style={{ ...cs.topProdRank, background: i === 0 ? "#fef3c7" : i === 1 ? "#f3f4f6" : i === 2 ? "#fde8d8" : "#f8fafc", color: i < 3 ? "#92400e" : "#6b7280" }}>
                    #{i + 1}
                  </span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={cs.topProdName}>{p.name}</p>
                    <div style={cs.topProdBar}>
                      <div style={{ ...cs.topProdFill, width: `${(p.sold / (stats.topProducts[0]?.sold || 1)) * 100}%` }} />
                    </div>
                  </div>
                  <div style={{ textAlign: "right", flexShrink: 0 }}>
                    <p style={cs.topProdSold}>{p.sold} sold</p>
                    <p style={cs.topProdRev}>₹{p.revenue.toLocaleString("en-IN")}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── Recent Orders table ── */}
      <div style={cs.card}>
        <div style={cs.cardHead}>
          <h3 style={cs.cardTitle}>Recent Orders</h3>
          <a href="/admin/orders" style={cs.viewAll}>View all →</a>
        </div>
        <div style={{ overflowX: "auto" }}>
          <table style={cs.table}>
            <thead>
              <tr>
                {["Order ID", "Customer", "Amount", "Payment", "Status", "Date"].map((h) => (
                  <th key={h} style={cs.th}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isLoading
                ? Array.from({ length: 5 }, (_, i) => (
                    <tr key={i}>
                      {Array.from({ length: 6 }, (_, j) => (
                        <td key={j} style={cs.td}><Skeleton h={16} /></td>
                      ))}
                    </tr>
                  ))
                : stats.recentOrders?.map((order, i) => (
                    <tr key={order._id} style={{ background: i % 2 === 0 ? "#fff" : "#f8fafc" }}>
                      <td style={cs.td}>
                        <span style={cs.orderId}>{order.orderId || order._id?.slice(-8).toUpperCase()}</span>
                      </td>
                      <td style={cs.td}>
                        <span style={{ fontWeight: 600, fontSize: 14, color: "#1A2A4A" }}>{order.customerName}</span>
                      </td>
                      <td style={cs.td}>
                        <span style={{ fontWeight: 700, color: "#1565C0", fontSize: 14 }}>
                          ₹{order.totalAmount.toLocaleString("en-IN")}
                        </span>
                      </td>
                      <td style={cs.td}>
                        <span style={{ ...cs.payChip, background: order.paymentMethod === "cod" ? "#fffbeb" : "#EFF6FF", color: order.paymentMethod === "cod" ? "#92400e" : "#1e40af" }}>
                          {order.paymentMethod?.toUpperCase()}
                        </span>
                      </td>
                      <td style={cs.td}><StatusBadge status={order.status} /></td>
                      <td style={{ ...cs.td, color: "#6b7280", fontSize: 13 }}>
                        {new Date(order.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                      </td>
                    </tr>
                  ))
              }
            </tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────

const cs: Record<string, React.CSSProperties> = {
  statGrid:    { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(190px, 1fr))", gap: 16, marginBottom: 24 },
  statCard:    { background: "#fff", borderRadius: 14, border: "1.5px solid #e5e7eb", padding: "20px 22px", transition: "box-shadow .2s" },
  statIcon:    { width: 42, height: 42, borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center" },
  statLabel:   { margin: "0 0 4px", fontSize: 12, color: "#6b7280", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.5px" },
  statValue:   { margin: "0 0 4px", fontSize: 26, fontWeight: 800, color: "#1A2A4A", lineHeight: 1.1 },
  statSub:     { margin: 0, fontSize: 12, color: "#9ca3af" },

  twoCol:      { display: "grid", gridTemplateColumns: "1.5fr 1fr", gap: 20, marginBottom: 24 },

  card:        { background: "#fff", borderRadius: 14, border: "1.5px solid #e5e7eb", padding: "22px 24px", marginBottom: 24 },
  cardHead:    { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 },
  cardTitle:   { fontFamily: "'Playfair Display',serif", fontSize: 17, fontWeight: 700, margin: 0, color: "#1A2A4A" },
  viewAll:     { fontSize: 13, color: "#1565C0", fontWeight: 600, textDecoration: "none" },

  topProdRow:  { display: "flex", alignItems: "center", gap: 12, padding: "10px 0", borderBottom: "1px solid #f3f4f6" },
  topProdRank: { width: 28, height: 28, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 800, flexShrink: 0 },
  topProdName: { margin: "0 0 5px", fontSize: 13, fontWeight: 600, color: "#1A2A4A", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
  topProdBar:  { height: 5, background: "#f1f5f9", borderRadius: 3, overflow: "hidden" },
  topProdFill: { height: "100%", background: "linear-gradient(90deg,#1565C0,#A8D8EA)", borderRadius: 3, transition: "width .6s" },
  topProdSold: { margin: "0 0 2px", fontSize: 13, fontWeight: 700, color: "#1A2A4A" },
  topProdRev:  { margin: 0, fontSize: 11, color: "#9ca3af" },

  table:       { width: "100%", borderCollapse: "collapse", minWidth: 600 },
  th:          { padding: "10px 16px", textAlign: "left", fontSize: 12, fontWeight: 700, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.5px", borderBottom: "2px solid #f1f5f9", whiteSpace: "nowrap" },
  td:          { padding: "13px 16px", fontSize: 14, color: "#374151", verticalAlign: "middle" },
  orderId:     { fontFamily: "monospace", fontSize: 13, fontWeight: 700, color: "#1A2A4A", background: "#f8fafc", padding: "3px 8px", borderRadius: 6, border: "1px solid #e5e7eb" },
  payChip:     { fontSize: 11, fontWeight: 700, padding: "3px 8px", borderRadius: 6 },
};
