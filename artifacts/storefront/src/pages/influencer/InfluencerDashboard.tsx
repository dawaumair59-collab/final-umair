import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";
import {
  MousePointer, ShoppingBag, IndianRupee, TrendingUp,
  Copy, Check, Link2, Gift, Users, Award,
} from "lucide-react";
import { useState } from "react";
import InfluencerLayout from "./InfluencerLayout";
import { useInfluencerAuth } from "@/context/InfluencerAuthContext";

// ── Mock data (replaces API when server is offline) ───────────────────────────

const WEEKLY_CLICKS = [
  { day: "Mon", clicks: 42,  conversions: 3  },
  { day: "Tue", clicks: 68,  conversions: 7  },
  { day: "Wed", clicks: 55,  conversions: 5  },
  { day: "Thu", clicks: 91,  conversions: 11 },
  { day: "Fri", clicks: 114, conversions: 14 },
  { day: "Sat", clicks: 138, conversions: 18 },
  { day: "Sun", clicks: 77,  conversions: 9  },
];

const RECENT_CONVERSIONS = [
  { id: "ORD-5821", product: "Men's Raincoat — Navy XL",    amount: 1299, date: "Today, 11:22 AM",   commission: 260 },
  { id: "ORD-5809", product: "Monsoon Poncho — Women S",    amount: 899,  date: "Today, 9:05 AM",    commission: 180 },
  { id: "ORD-5791", product: "Kids Rainsuit — Teal M",      amount: 749,  date: "Yesterday, 7:41 PM",commission: 150 },
  { id: "ORD-5776", product: "Men's Raincoat — Olive L",    amount: 1299, date: "Yesterday, 2:13 PM",commission: 260 },
  { id: "ORD-5754", product: "Accessories Kit",             amount: 599,  date: "2 days ago",         commission: 120 },
];

const ACTIVE_CAMPAIGNS = [
  { name: "Monsoon Sale 2025",    discount: "20% OFF",   end: "31 May 2025",   status: "active"  },
  { name: "New Arrivals Launch",  discount: "₹100 OFF",  end: "15 May 2025",   status: "active"  },
  { name: "Ponchos Fest",         discount: "15% OFF",   end: "10 May 2025",   status: "ending"  },
];

// ── Helpers ──────────────────────────────────────────────────────────────────

function StatCard({ label, value, sub, icon, color }: {
  label: string; value: string; sub: string; icon: React.ReactNode; color: string;
}) {
  return (
    <div style={{ background: "#fff", borderRadius: 14, padding: "22px 24px", boxShadow: "0 1px 4px rgba(0,0,0,.06)", display: "flex", gap: 16, alignItems: "flex-start" }}>
      <div style={{ width: 46, height: 46, borderRadius: 12, background: color + "18", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, color }}>
        {icon}
      </div>
      <div>
        <p style={{ margin: "0 0 4px", fontSize: 13, color: "#6b7280", fontWeight: 500 }}>{label}</p>
        <p style={{ margin: "0 0 4px", fontSize: 26, fontWeight: 800, color: "#1A2A4A", lineHeight: 1 }}>{value}</p>
        <p style={{ margin: 0, fontSize: 12, color: "#9ca3af" }}>{sub}</p>
      </div>
    </div>
  );
}

function CopyField({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);
  function copy() {
    navigator.clipboard.writeText(value).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }
  return (
    <div style={{ marginBottom: 12 }}>
      <p style={{ margin: "0 0 6px", fontSize: 12, fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.5px" }}>{label}</p>
      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
        <div style={{ flex: 1, background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 8, padding: "9px 13px", fontSize: 13, color: "#1A2A4A", fontFamily: "monospace", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {value}
        </div>
        <button onClick={copy} style={{ flexShrink: 0, padding: "9px 14px", background: copied ? "#ecfdf5" : "#1565C0", color: copied ? "#059669" : "#fff", border: "none", borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", gap: 5, transition: "all .2s" }}>
          {copied ? <><Check size={14} /> Copied!</> : <><Copy size={14} /> Copy</>}
        </button>
      </div>
    </div>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────

export default function InfluencerDashboard() {
  const { influencer } = useInfluencerAuth();

  const totalClicks      = WEEKLY_CLICKS.reduce((s, d) => s + d.clicks, 0);
  const totalConversions = WEEKLY_CLICKS.reduce((s, d) => s + d.conversions, 0);
  const totalRevenue     = RECENT_CONVERSIONS.reduce((s, o) => s + o.amount, 0);
  const totalCommission  = RECENT_CONVERSIONS.reduce((s, o) => s + o.commission, 0);
  const convRate         = ((totalConversions / totalClicks) * 100).toFixed(1);

  const referralLink = `https://www.princerainwear.in/?ref=${influencer?.promoCode?.toLowerCase() ?? "demo"}`;
  const promoCode    = influencer?.promoCode ?? "PRINCE20";

  return (
    <InfluencerLayout title="Dashboard">
      {/* Welcome banner */}
      <div style={s.banner}>
        <div>
          <h2 style={s.bannerTitle}>Welcome back, {influencer?.name?.split(" ")[0] ?? "Influencer"}! 👋</h2>
          <p style={s.bannerSub}>Here's how your campaigns performed this week.</p>
        </div>
        <div style={s.bannerTier}>
          <Award size={20} color="#f59e0b" />
          <span style={{ fontWeight: 700, color: "#f59e0b" }}>{influencer?.tier ?? "Gold"} Tier</span>
        </div>
      </div>

      {/* Stats */}
      <div style={s.statsGrid}>
        <StatCard label="Total Clicks"       value={totalClicks.toLocaleString()}  sub="This week"         icon={<MousePointer size={20} />}  color="#1565C0" />
        <StatCard label="Conversions"        value={totalConversions.toString()}    sub={`${convRate}% rate`} icon={<ShoppingBag size={20} />}    color="#059669" />
        <StatCard label="Revenue Generated"  value={`₹${totalRevenue.toLocaleString()}`} sub="This week"   icon={<IndianRupee size={20} />}    color="#7c3aed" />
        <StatCard label="Your Commission"    value={`₹${totalCommission.toLocaleString()}`} sub="Pending payout" icon={<TrendingUp size={20} />} color="#f59e0b" />
      </div>

      {/* Chart + Referral tools row */}
      <div style={s.midRow}>
        {/* Performance Chart */}
        <div style={s.card}>
          <h3 style={s.cardTitle}>Weekly Performance</h3>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={WEEKLY_CLICKS} margin={{ top: 5, right: 10, bottom: 0, left: -10 }}>
              <defs>
                <linearGradient id="clickGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#1565C0" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#1565C0" stopOpacity={0}   />
                </linearGradient>
                <linearGradient id="convGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#059669" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#059669" stopOpacity={0}   />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="day" tick={{ fontSize: 12, fill: "#9ca3af" }} />
              <YAxis tick={{ fontSize: 12, fill: "#9ca3af" }} />
              <Tooltip contentStyle={{ borderRadius: 10, border: "none", boxShadow: "0 4px 20px rgba(0,0,0,.1)", fontSize: 13 }} />
              <Area type="monotone" dataKey="clicks"      stroke="#1565C0" fill="url(#clickGrad)" strokeWidth={2} name="Clicks" />
              <Area type="monotone" dataKey="conversions" stroke="#059669" fill="url(#convGrad)"  strokeWidth={2} name="Conversions" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Referral Tools */}
        <div style={s.card}>
          <h3 style={s.cardTitle}>
            <Link2 size={16} style={{ marginRight: 7, color: "#1565C0" }} />
            Your Referral Tools
          </h3>
          <CopyField label="Referral Link" value={referralLink} />
          <CopyField label="Promo Code"    value={promoCode}    />

          <div style={s.divider} />

          <h4 style={s.sectionTitle}>Active Campaigns</h4>
          {ACTIVE_CAMPAIGNS.map((c) => (
            <div key={c.name} style={s.campaignRow}>
              <div style={{ flex: 1 }}>
                <p style={s.campaignName}>{c.name}</p>
                <p style={s.campaignMeta}>Ends {c.end}</p>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={s.discountBadge}>{c.discount}</span>
                <span style={{ ...s.statusDot, background: c.status === "active" ? "#059669" : "#f59e0b" }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Recent Conversions table */}
      <div style={{ ...s.card, marginTop: 24 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 18 }}>
          <h3 style={s.cardTitle}><Gift size={16} style={{ marginRight: 7, color: "#1565C0" }} />Recent Conversions</h3>
          <span style={s.badge}>{RECENT_CONVERSIONS.length} orders</span>
        </div>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
            <thead>
              <tr style={{ borderBottom: "2px solid #f1f5f9" }}>
                {["Order ID", "Product", "Order Value", "Your Commission", "Date"].map((h) => (
                  <th key={h} style={{ padding: "8px 12px", textAlign: "left", fontSize: 12, fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.5px", whiteSpace: "nowrap" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {RECENT_CONVERSIONS.map((o) => (
                <tr key={o.id} style={{ borderBottom: "1px solid #f8fafc" }}>
                  <td style={s.td}><span style={{ color: "#1565C0", fontWeight: 600 }}>{o.id}</span></td>
                  <td style={s.td}>{o.product}</td>
                  <td style={s.td}>₹{o.amount.toLocaleString()}</td>
                  <td style={s.td}><span style={{ color: "#059669", fontWeight: 700 }}>₹{o.commission}</span></td>
                  <td style={{ ...s.td, color: "#9ca3af", fontSize: 12 }}>{o.date}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Community / followers stub */}
      <div style={{ ...s.card, marginTop: 24, background: "linear-gradient(135deg,#1A2A4A 0%,#1565C0 100%)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <Users size={36} color="#A8D8EA" />
          <div>
            <h3 style={{ margin: "0 0 4px", color: "#fff", fontSize: 17, fontWeight: 700 }}>Grow Your Audience</h3>
            <p style={{ margin: 0, color: "rgba(255,255,255,.65)", fontSize: 14 }}>
              Share your referral link on Instagram, YouTube or WhatsApp and earn 20% commission on every sale.
            </p>
          </div>
          <a href={referralLink} target="_blank" rel="noreferrer"
            style={{ marginLeft: "auto", flexShrink: 0, padding: "10px 20px", background: "#A8D8EA", color: "#1A2A4A", borderRadius: 10, fontWeight: 700, fontSize: 14, textDecoration: "none", whiteSpace: "nowrap" }}>
            Share Now →
          </a>
        </div>
      </div>
    </InfluencerLayout>
  );
}

const s: Record<string, React.CSSProperties> = {
  banner:        { background: "#fff", borderRadius: 14, padding: "22px 28px", marginBottom: 24, display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12, boxShadow: "0 1px 4px rgba(0,0,0,.06)" },
  bannerTitle:   { margin: "0 0 4px", fontFamily: "'Playfair Display',serif", fontSize: 22, fontWeight: 700, color: "#1A2A4A" },
  bannerSub:     { margin: 0, fontSize: 14, color: "#6b7280" },
  bannerTier:    { display: "flex", alignItems: "center", gap: 7, background: "#fffbeb", border: "1.5px solid #fde68a", borderRadius: 20, padding: "6px 16px" },
  statsGrid:     { display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(200px,1fr))", gap: 16, marginBottom: 24 },
  midRow:        { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 },
  card:          { background: "#fff", borderRadius: 14, padding: "22px 24px", boxShadow: "0 1px 4px rgba(0,0,0,.06)" },
  cardTitle:     { margin: "0 0 18px", fontSize: 16, fontWeight: 700, color: "#1A2A4A", display: "flex", alignItems: "center" },
  divider:       { height: 1, background: "#f1f5f9", margin: "18px 0" },
  sectionTitle:  { margin: "0 0 12px", fontSize: 13, fontWeight: 700, color: "#374151", textTransform: "uppercase", letterSpacing: "0.5px" },
  campaignRow:   { display: "flex", alignItems: "center", padding: "10px 0", borderBottom: "1px solid #f8fafc" },
  campaignName:  { margin: "0 0 2px", fontSize: 14, fontWeight: 600, color: "#1A2A4A" },
  campaignMeta:  { margin: 0, fontSize: 12, color: "#9ca3af" },
  discountBadge: { background: "#eff6ff", color: "#1565C0", borderRadius: 6, padding: "3px 8px", fontSize: 12, fontWeight: 700 },
  statusDot:     { width: 8, height: 8, borderRadius: "50%", flexShrink: 0 },
  badge:         { background: "#eff6ff", color: "#1565C0", borderRadius: 20, padding: "3px 12px", fontSize: 12, fontWeight: 700 },
  td:            { padding: "12px", color: "#374151", verticalAlign: "middle" },
};
