import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";

const API_BASE    = import.meta.env.VITE_API_URL ?? "/api";
const SITE_ORIGIN = import.meta.env.VITE_SITE_URL ?? window.location.origin;

function authHeaders() {
  const token = localStorage.getItem("influencerToken");
  return { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
}

// ─── Stat Card ──────────────────────────────────────────────────────────────
function StatCard({ label, value, sub, accent }) {
  return (
    <div style={{ ...styles.statCard, borderTop: `4px solid ${accent}` }}>
      <p style={styles.statLabel}>{label}</p>
      <p style={{ ...styles.statValue, color: accent }}>{value}</p>
      {sub && <p style={styles.statSub}>{sub}</p>}
    </div>
  );
}

// ─── Copy button ────────────────────────────────────────────────────────────
function CopyButton({ text }) {
  const [copied, setCopied] = useState(false);
  function copy() {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }
  return (
    <button onClick={copy} style={styles.copyBtn}>
      {copied ? "✓ Copied!" : "Copy"}
    </button>
  );
}

// ─── Main Dashboard ─────────────────────────────────────────────────────────
export default function InfluencerDashboard() {
  const navigate = useNavigate();
  const [data, setData]       = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState("");

  const fetchStats = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/influencer/my-stats`, {
        headers:     authHeaders(),
        credentials: "include",
      });

      if (res.status === 401) {
        localStorage.removeItem("influencerToken");
        navigate("/influencer/login");
        return;
      }

      const json = await res.json();
      if (!json.success) throw new Error(json.message);
      setData(json);
    } catch (err) {
      setError(err.message ?? "Failed to load dashboard.");
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    if (!localStorage.getItem("influencerToken")) {
      navigate("/influencer/login");
      return;
    }
    fetchStats();
  }, [fetchStats, navigate]);

  function logout() {
    localStorage.removeItem("influencerToken");
    navigate("/influencer/login");
  }

  if (loading) return <div style={styles.center}><div style={styles.spinner} /></div>;
  if (error)   return <div style={styles.center}><p style={{ color: "#b91c1c" }}>{error}</p></div>;
  if (!data)   return null;

  const { influencer, stats, recentOrders } = data;
  const affiliateLink = `${SITE_ORIGIN}?ref=${influencer.affiliateSlug}`;

  const fmt = (n) =>
    typeof n === "number"
      ? "₹" + n.toLocaleString("en-IN", { maximumFractionDigits: 0 })
      : "₹0";

  return (
    <div style={styles.page}>
      {/* ── Top Nav ── */}
      <nav style={styles.nav}>
        <div style={styles.navBrand}>
          <span style={{ fontSize: "22px" }}>☂</span>
          <span style={styles.navTitle}>PRINCE RAINWEAR</span>
          <span style={styles.navBadge}>Influencer</span>
        </div>
        <button onClick={logout} style={styles.logoutBtn}>Sign Out</button>
      </nav>

      <div style={styles.content}>
        {/* ── Welcome ── */}
        <div style={styles.welcomeCard}>
          <div>
            <h1 style={styles.welcome}>Welcome back, {influencer.name.split(" ")[0]}! 👋</h1>
            <p style={styles.welcomeSub}>Here's how your promotions are performing.</p>
          </div>
          <button onClick={fetchStats} style={styles.refreshBtn}>↻ Refresh</button>
        </div>

        {/* ── Promo Tools ── */}
        <div style={styles.toolsGrid}>
          <div style={styles.toolCard}>
            <p style={styles.toolLabel}>Your Promo Code</p>
            <div style={styles.toolRow}>
              <span style={styles.codeTag}>{influencer.promoCode}</span>
              <CopyButton text={influencer.promoCode} />
            </div>
            <p style={styles.toolNote}>
              Gives customers <strong>{influencer.discountPercent}% off</strong> their order
            </p>
          </div>
          <div style={styles.toolCard}>
            <p style={styles.toolLabel}>Your Affiliate Link</p>
            <div style={styles.toolRow}>
              <span style={styles.linkText}>{affiliateLink}</span>
              <CopyButton text={affiliateLink} />
            </div>
            <p style={styles.toolNote}>
              Cookie tracks for <strong>{influencer.cookieDurationDays} days</strong> after the click
            </p>
          </div>
        </div>

        {/* ── Stat Cards ── */}
        <h2 style={styles.sectionTitle}>Overall Performance</h2>
        <div style={styles.statsGrid}>
          <StatCard
            label="Total Orders"
            value={stats.totalOrders}
            sub="Combined (code + link)"
            accent="#1565C0"
          />
          <StatCard
            label="Revenue Generated"
            value={fmt(stats.totalRevenue)}
            sub="Total sales you drove"
            accent="#1A2A4A"
          />
          <StatCard
            label="My Commission"
            value={fmt(stats.commissionEarned)}
            sub={`${influencer.commissionPercent}% of revenue`}
            accent="#059669"
          />
        </div>

        {/* ── Breakdown ── */}
        <div style={styles.breakdownGrid}>
          {/* Via Promo Code */}
          <div style={styles.breakdownCard}>
            <div style={{ ...styles.breakdownHeader, background: "#EFF6FF" }}>
              <span style={styles.breakdownIcon}>🏷️</span>
              <div>
                <p style={styles.breakdownTitle}>Via Promo Code</p>
                <p style={styles.breakdownCode}>{influencer.promoCode}</p>
              </div>
            </div>
            <div style={styles.breakdownBody}>
              <BreakdownRow label="Orders"          value={stats.codeOrders.count} />
              <BreakdownRow label="Revenue"         value={fmt(stats.codeOrders.revenue)} />
              <BreakdownRow label="Discount Given"  value={fmt(stats.codeOrders.discountGiven)} color="#b91c1c" />
              <BreakdownRow
                label="Commission"
                value={fmt(Math.round(stats.codeOrders.revenue * influencer.commissionPercent / 100))}
                color="#059669"
              />
            </div>
          </div>

          {/* Via Affiliate Link */}
          <div style={styles.breakdownCard}>
            <div style={{ ...styles.breakdownHeader, background: "#ECFDF5" }}>
              <span style={styles.breakdownIcon}>🔗</span>
              <div>
                <p style={styles.breakdownTitle}>Via Affiliate Link</p>
                <p style={styles.breakdownCode}>?ref={influencer.affiliateSlug}</p>
              </div>
            </div>
            <div style={styles.breakdownBody}>
              <BreakdownRow label="Orders"     value={stats.linkOrders.count} />
              <BreakdownRow label="Revenue"    value={fmt(stats.linkOrders.revenue)} />
              <BreakdownRow label="Discount Given" value="—" />
              <BreakdownRow
                label="Commission"
                value={fmt(Math.round(stats.linkOrders.revenue * influencer.commissionPercent / 100))}
                color="#059669"
              />
            </div>
          </div>
        </div>

        {/* ── Recent Orders ── */}
        <h2 style={styles.sectionTitle}>Recent Orders</h2>
        {recentOrders.length === 0 ? (
          <p style={styles.emptyMsg}>No orders yet. Share your promo code or affiliate link to get started!</p>
        ) : (
          <div style={styles.tableWrap}>
            <table style={styles.table}>
              <thead>
                <tr>
                  {["Order ID", "Date", "Amount", "Source", "Status"].map((h) => (
                    <th key={h} style={styles.th}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {recentOrders.map((order, i) => (
                  <tr key={order.orderId} style={{ background: i % 2 === 0 ? "#fff" : "#f8fafc" }}>
                    <td style={styles.td}>
                      <span style={styles.orderId}>{order.orderId}</span>
                    </td>
                    <td style={styles.td}>
                      {new Date(order.createdAt).toLocaleDateString("en-IN", {
                        day: "numeric", month: "short", year: "numeric",
                      })}
                    </td>
                    <td style={styles.td}>{fmt(order.totalAmount)}</td>
                    <td style={styles.td}>
                      <span style={{
                        ...styles.sourceBadge,
                        background: order.attributionSource === "promo_code" ? "#EFF6FF" : "#ECFDF5",
                        color:      order.attributionSource === "promo_code" ? "#1565C0" : "#059669",
                      }}>
                        {order.attributionSource === "promo_code" ? "🏷️ Promo" : "🔗 Link"}
                      </span>
                    </td>
                    <td style={styles.td}>
                      <span style={{
                        ...styles.statusBadge,
                        ...statusStyle(order.orderStatus),
                      }}>
                        {order.orderStatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function BreakdownRow({ label, value, color }) {
  return (
    <div style={styles.breakdownRow}>
      <span style={styles.breakdownRowLabel}>{label}</span>
      <span style={{ ...styles.breakdownRowValue, color: color ?? "#1A2A4A" }}>{value}</span>
    </div>
  );
}

function statusStyle(status) {
  const map = {
    placed:     { background: "#fef9c3", color: "#854d0e" },
    confirmed:  { background: "#dbeafe", color: "#1e40af" },
    shipped:    { background: "#e0e7ff", color: "#3730a3" },
    delivered:  { background: "#dcfce7", color: "#166534" },
    cancelled:  { background: "#fee2e2", color: "#991b1b" },
  };
  return map[status] ?? { background: "#f3f4f6", color: "#374151" };
}

// ─── Styles ─────────────────────────────────────────────────────────────────
const styles = {
  page: {
    minHeight:   "100vh",
    background:  "#f0f4f8",
    fontFamily:  "'Segoe UI', Arial, sans-serif",
    color:       "#1A2A4A",
  },
  nav: {
    background:     "#1A2A4A",
    padding:        "0 24px",
    height:         "60px",
    display:        "flex",
    alignItems:     "center",
    justifyContent: "space-between",
    position:       "sticky",
    top:            0,
    zIndex:         100,
    boxShadow:      "0 2px 8px rgba(0,0,0,.2)",
  },
  navBrand: { display: "flex", alignItems: "center", gap: "10px" },
  navTitle: { color: "#ffffff", fontWeight: "800", letterSpacing: "1.5px", fontSize: "15px" },
  navBadge: {
    background:    "#A8D8EA",
    color:         "#1A2A4A",
    fontSize:      "11px",
    fontWeight:    "700",
    padding:       "2px 8px",
    borderRadius:  "12px",
    letterSpacing: "0.5px",
  },
  logoutBtn: {
    background:   "transparent",
    border:       "1.5px solid rgba(168,216,234,0.5)",
    color:        "#A8D8EA",
    padding:      "7px 16px",
    borderRadius: "8px",
    cursor:       "pointer",
    fontSize:     "13px",
    fontWeight:   "600",
  },
  content: { maxWidth: "1100px", margin: "0 auto", padding: "28px 24px 48px" },

  welcomeCard: {
    background:     "#ffffff",
    borderRadius:   "12px",
    padding:        "24px 28px",
    display:        "flex",
    alignItems:     "center",
    justifyContent: "space-between",
    marginBottom:   "24px",
    boxShadow:      "0 1px 4px rgba(0,0,0,.06)",
    flexWrap:       "wrap",
    gap:            "12px",
  },
  welcome:    { margin: 0, fontSize: "22px", fontWeight: "700", color: "#1A2A4A" },
  welcomeSub: { margin: "4px 0 0", fontSize: "14px", color: "#6b7280" },
  refreshBtn: {
    background:   "#A8D8EA",
    border:       "none",
    color:        "#1A2A4A",
    padding:      "8px 18px",
    borderRadius: "8px",
    fontWeight:   "600",
    cursor:       "pointer",
    fontSize:     "14px",
  },

  toolsGrid: {
    display:             "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
    gap:                 "16px",
    marginBottom:        "28px",
  },
  toolCard: {
    background:   "#ffffff",
    borderRadius: "12px",
    padding:      "20px 24px",
    boxShadow:    "0 1px 4px rgba(0,0,0,.06)",
  },
  toolLabel: { margin: "0 0 10px", fontSize: "12px", fontWeight: "700", color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.8px" },
  toolRow:   { display: "flex", alignItems: "center", gap: "10px", marginBottom: "8px", flexWrap: "wrap" },
  codeTag: {
    background:    "#1A2A4A",
    color:         "#A8D8EA",
    padding:       "6px 14px",
    borderRadius:  "6px",
    fontWeight:    "800",
    fontSize:      "18px",
    letterSpacing: "2px",
  },
  linkText: {
    fontSize:     "13px",
    color:        "#1565C0",
    wordBreak:    "break-all",
    flex:         1,
    fontWeight:   "500",
  },
  toolNote: { margin: 0, fontSize: "13px", color: "#6b7280" },
  copyBtn: {
    background:   "#1565C0",
    color:        "#fff",
    border:       "none",
    padding:      "6px 14px",
    borderRadius: "6px",
    cursor:       "pointer",
    fontSize:     "13px",
    fontWeight:   "600",
    whiteSpace:   "nowrap",
    flexShrink:   0,
  },

  sectionTitle: { fontSize: "18px", fontWeight: "700", margin: "0 0 16px", color: "#1A2A4A" },

  statsGrid: {
    display:             "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
    gap:                 "16px",
    marginBottom:        "28px",
  },
  statCard: {
    background:   "#ffffff",
    borderRadius: "12px",
    padding:      "20px 24px",
    boxShadow:    "0 1px 4px rgba(0,0,0,.06)",
  },
  statLabel: { margin: "0 0 8px", fontSize: "13px", color: "#6b7280", fontWeight: "600" },
  statValue: { margin: "0 0 4px", fontSize: "28px", fontWeight: "800" },
  statSub:   { margin: 0, fontSize: "12px", color: "#9ca3af" },

  breakdownGrid: {
    display:             "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
    gap:                 "16px",
    marginBottom:        "28px",
  },
  breakdownCard: {
    background:   "#ffffff",
    borderRadius: "12px",
    overflow:     "hidden",
    boxShadow:    "0 1px 4px rgba(0,0,0,.06)",
  },
  breakdownHeader: {
    padding: "16px 20px",
    display: "flex",
    alignItems: "center",
    gap: "12px",
  },
  breakdownIcon:  { fontSize: "24px" },
  breakdownTitle: { margin: "0 0 2px", fontWeight: "700", fontSize: "15px", color: "#1A2A4A" },
  breakdownCode:  { margin: 0, fontSize: "13px", color: "#6b7280", fontFamily: "monospace" },
  breakdownBody:  { padding: "12px 20px 16px" },
  breakdownRow:   { display: "flex", justifyContent: "space-between", padding: "7px 0", borderBottom: "1px solid #f3f4f6" },
  breakdownRowLabel: { fontSize: "14px", color: "#6b7280" },
  breakdownRowValue: { fontSize: "14px", fontWeight: "600" },

  tableWrap: { background: "#ffffff", borderRadius: "12px", overflow: "auto", boxShadow: "0 1px 4px rgba(0,0,0,.06)" },
  table:     { width: "100%", borderCollapse: "collapse", minWidth: "560px" },
  th: {
    padding:     "12px 16px",
    background:  "#1A2A4A",
    color:       "#A8D8EA",
    fontSize:    "13px",
    fontWeight:  "700",
    textAlign:   "left",
    letterSpacing: "0.5px",
  },
  td:      { padding: "12px 16px", fontSize: "14px", color: "#374151", verticalAlign: "middle" },
  orderId: { fontFamily: "monospace", fontWeight: "700", color: "#1A2A4A", fontSize: "13px" },
  sourceBadge: {
    display:      "inline-block",
    padding:      "3px 10px",
    borderRadius: "12px",
    fontSize:     "12px",
    fontWeight:   "600",
  },
  statusBadge: {
    display:       "inline-block",
    padding:       "3px 10px",
    borderRadius:  "12px",
    fontSize:      "12px",
    fontWeight:    "600",
    textTransform: "capitalize",
  },
  emptyMsg: { color: "#6b7280", fontSize: "15px", textAlign: "center", padding: "40px 0" },
  center:   { display: "flex", alignItems: "center", justifyContent: "center", minHeight: "60vh" },
  spinner: {
    width:        "40px",
    height:       "40px",
    border:       "4px solid #A8D8EA",
    borderTop:    "4px solid #1565C0",
    borderRadius: "50%",
    animation:    "spin 0.8s linear infinite",
  },
};
