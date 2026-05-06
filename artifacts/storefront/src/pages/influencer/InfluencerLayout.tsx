import { type ReactNode, useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import PrinceLogo from "@assets/prince-logo-transparent.png";
import {
  LayoutDashboard, Link2, TrendingUp, Gift,
  MessageSquare, LogOut, Menu, X, ChevronRight, Star,
} from "lucide-react";
import { useInfluencerAuth } from "@/context/InfluencerAuthContext";

const NAV = [
  { label: "Dashboard",    icon: LayoutDashboard, path: "/influencer/dashboard"   },
  { label: "My Links",     icon: Link2,            path: "/influencer/links"       },
  { label: "Performance",  icon: TrendingUp,       path: "/influencer/performance" },
  { label: "Promo Codes",  icon: Gift,             path: "/influencer/promo"       },
  { label: "Messages",     icon: MessageSquare,    path: "/influencer/messages"    },
];

const TIER_COLOR: Record<string, string> = {
  Bronze: "#cd7f32",
  Silver: "#9ca3af",
  Gold:   "#f59e0b",
};

export default function InfluencerLayout({ children, title }: { children: ReactNode; title?: string }) {
  const [location]              = useLocation();
  const { influencer, logout }  = useInfluencerAuth();
  const [sideOpen, setSideOpen] = useState(false);

  const pageTitle = title ?? NAV.find((n) => location.startsWith(n.path))?.label ?? "Dashboard";
  const tier      = influencer?.tier ?? "Bronze";
  const tierColor = TIER_COLOR[tier] ?? TIER_COLOR.Bronze;
  const initials  = influencer?.name?.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase() ?? "IN";

  const closeSidebar = () => setSideOpen(false);
  const openSidebar  = () => setSideOpen(true);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeSidebar();
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, []);

  return (
    <div style={s.shell}>
      <style>{`
        @media (min-width: 900px) {
          .inf-side-close { display: none !important; }
          .inf-sidebar {
            transform: translateX(0) !important;
            position: relative !important;
          }
        }
        .inf-nav-item:hover {
          background: rgba(168,216,234,.12);
          color: #A8D8EA;
        }
        .inf-close-btn:hover {
          color: #fff !important;
          background: rgba(255,255,255,.1) !important;
          border-radius: 6px;
        }
      `}</style>

      {/* ── Mobile overlay ── */}
      {sideOpen && (
        <div
          style={s.overlay}
          onClick={closeSidebar}
          aria-hidden="true"
        />
      )}

      {/* ── Sidebar ── */}
      <aside
        className="inf-sidebar"
        style={{
          ...s.sidebar,
          transform: sideOpen ? "translateX(0)" : "translateX(-100%)",
        }}
      >
        {/* Brand header */}
        <div style={s.sideHeader}>
          <div style={s.sideLogo}>
            <img
              src={PrinceLogo}
              alt="Prince Rainwear"
              style={{ height: 28, width: "auto", objectFit: "contain", background: "none", display: "block" }}
            />
            <p style={s.sideLogoSub}>Influencer Portal</p>
          </div>
          <button
            className="inf-side-close inf-close-btn"
            onClick={closeSidebar}
            style={s.sideClose}
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        </div>

        {/* Tier badge */}
        <div style={s.tierWrap}>
          <div style={{ ...s.tierBadge, borderColor: tierColor, color: tierColor }}>
            <Star size={12} fill={tierColor} color={tierColor} />
            {tier} Tier
          </div>
          <p style={s.promoText}>Promo: <strong style={{ color: "#A8D8EA" }}>{influencer?.promoCode ?? "—"}</strong></p>
        </div>

        {/* Nav links */}
        <nav style={s.nav}>
          {NAV.map(({ label, icon: Icon, path }) => {
            const active = location.startsWith(path);
            return (
              <Link
                key={path}
                href={path}
                onClick={closeSidebar}
                className="inf-nav-item"
                style={{ ...s.navItem, ...(active ? s.navActive : {}) }}
              >
                <Icon size={18} style={{ flexShrink: 0 }} />
                <span>{label}</span>
                {active && <ChevronRight size={14} style={{ marginLeft: "auto", opacity: .6 }} />}
              </Link>
            );
          })}
        </nav>

        {/* User footer */}
        <div style={s.sideFooter}>
          <div style={s.avatar}>{initials}</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={s.userName}>{influencer?.name ?? "Influencer"}</p>
            <p style={s.userHandle}>{influencer?.handle ?? ""}</p>
          </div>
          <button onClick={logout} style={s.logoutBtn} title="Sign out">
            <LogOut size={16} />
          </button>
        </div>
      </aside>

      {/* ── Main area ── */}
      <div style={s.main}>
        <header style={s.header}>
          <button onClick={openSidebar} style={s.menuBtn} aria-label="Open sidebar">
            <Menu size={20} />
          </button>
          <h1 style={s.pageTitle}>{pageTitle}</h1>
          <div style={s.headerRight}>
            <div style={{ ...s.tierPill, background: tierColor + "22", color: tierColor }}>
              <Star size={11} fill={tierColor} color={tierColor} /> {tier}
            </div>
            <div style={s.headerAvatar}>{initials}</div>
          </div>
        </header>
        <main style={s.content}>{children}</main>
      </div>
    </div>
  );
}

const SIDEBAR_W = 240;

const s: Record<string, React.CSSProperties> = {
  shell:       { display: "flex", minHeight: "100vh", fontFamily: "'DM Sans',sans-serif", background: "#f1f5f9" },
  overlay:     { position: "fixed", inset: 0, background: "rgba(0,0,0,.45)", zIndex: 99, cursor: "pointer" },
  sidebar:     { width: SIDEBAR_W, flexShrink: 0, background: "#1A2A4A", display: "flex", flexDirection: "column", position: "fixed", top: 0, left: 0, bottom: 0, zIndex: 100, transition: "transform .25s ease" },

  sideHeader:  { padding: "20px 20px 16px", borderBottom: "1px solid rgba(255,255,255,.08)", display: "flex", alignItems: "center", justifyContent: "space-between" },
  sideLogo:    { display: "flex", alignItems: "center", gap: 10 },
  sideLogoText:{ margin: 0, fontWeight: 800, fontSize: 13, color: "#fff", letterSpacing: "1.5px" },
  sideLogoSub: { margin: 0, fontSize: 10, color: "rgba(255,255,255,.45)", letterSpacing: "0.5px", textTransform: "uppercase" },
  sideClose:   { background: "none", border: "none", cursor: "pointer", color: "rgba(255,255,255,.7)", padding: "6px", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999, position: "relative", pointerEvents: "auto", transition: "color .15s" },

  tierWrap:    { padding: "14px 20px", borderBottom: "1px solid rgba(255,255,255,.06)" },
  tierBadge:   { display: "inline-flex", alignItems: "center", gap: 5, border: "1.5px solid", borderRadius: 20, padding: "3px 10px", fontSize: 12, fontWeight: 700, marginBottom: 6 },
  promoText:   { margin: 0, fontSize: 12, color: "rgba(255,255,255,.5)" },

  nav:         { flex: 1, padding: "16px 12px", display: "flex", flexDirection: "column", gap: 2, overflowY: "auto" },
  navItem:     { display: "flex", alignItems: "center", gap: 12, padding: "10px 14px", borderRadius: 10, color: "rgba(255,255,255,.6)", textDecoration: "none", fontSize: 14, fontWeight: 500, transition: "all .18s" },
  navActive:   { background: "rgba(168,216,234,.15)", color: "#A8D8EA", fontWeight: 700 },

  sideFooter:  { padding: "16px 16px 20px", borderTop: "1px solid rgba(255,255,255,.08)", display: "flex", alignItems: "center", gap: 10 },
  avatar:      { width: 36, height: 36, borderRadius: "50%", background: "rgba(168,216,234,.2)", color: "#A8D8EA", fontSize: 12, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 },
  userName:    { margin: 0, fontSize: 13, fontWeight: 700, color: "#fff", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
  userHandle:  { margin: 0, fontSize: 11, color: "rgba(255,255,255,.4)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
  logoutBtn:   { background: "none", border: "none", cursor: "pointer", color: "rgba(255,255,255,.4)", padding: 6, flexShrink: 0, display: "flex" },

  main:        { flex: 1, display: "flex", flexDirection: "column", minWidth: 0 },
  header:      { background: "#fff", borderBottom: "1px solid #e2e8f0", padding: "0 28px", height: 62, display: "flex", alignItems: "center", gap: 16, position: "sticky", top: 0, zIndex: 10 },
  menuBtn:     { background: "none", border: "none", cursor: "pointer", color: "#374151", display: "flex", padding: 4 },
  pageTitle:   { margin: 0, fontFamily: "'Playfair Display',serif", fontSize: 20, fontWeight: 700, color: "#1A2A4A" },
  headerRight: { marginLeft: "auto", display: "flex", alignItems: "center", gap: 10 },
  tierPill:    { display: "flex", alignItems: "center", gap: 4, padding: "4px 10px", borderRadius: 20, fontSize: 12, fontWeight: 700 },
  headerAvatar:{ width: 36, height: 36, borderRadius: "50%", background: "#1565C0", color: "#fff", fontSize: 13, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center" },
  content:     { flex: 1, padding: "28px 28px 48px", maxWidth: 1400 },
};
