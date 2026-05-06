import { useState, useRef, useEffect } from "react";
import { Link, useLocation } from "wouter";
import PrinceLogo from "@assets/prince-logo-transparent.png";
import { Heart, ShoppingBag, User, Search, X, ChevronRight, Mic } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";

const CATEGORIES = ["Men", "Women", "Kids", "Ponchos", "Accessories"];

const SEARCH_SUGGESTIONS = [
  "Men's Raincoat", "Women's Raincoat", "Kids Raincoat", "Poncho",
  "Waterproof Jacket", "Rain Accessories", "Monsoon Special",
  "Lightweight Raincoat", "Heavy Duty Raincoat", "Rain Boots",
];

export default function Navbar() {
  const [scrolled,      setScrolled]      = useState(false);
  const [searchVal,     setSearchVal]     = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const mobileSearchRef  = useRef<HTMLInputElement>(null);
  const desktopSearchRef = useRef<HTMLInputElement>(null);
  const dropdownRef      = useRef<HTMLDivElement>(null);

  const filteredSuggestions = searchVal.trim().length > 0
    ? SEARCH_SUGGESTIONS.filter((s) => s.toLowerCase().includes(searchVal.toLowerCase())).slice(0, 6)
    : SEARCH_SUGGESTIONS.slice(0, 6);
  const showDrop = searchFocused && searchVal.trim().length > 0 && filteredSuggestions.length > 0;

  const { itemCount, isOpen, openCart, closeCart, items, removeItem, updateQty, summary } = useCart();
  const { count: wishCount } = useWishlist();
  const [location] = useLocation();

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 8);
    window.addEventListener("scroll", fn, { passive: true });
    return () => window.removeEventListener("scroll", fn);
  }, []);

  function doSearch() {
    if (searchVal.trim()) {
      window.location.href = `/products?q=${encodeURIComponent(searchVal.trim())}`;
    }
  }

  return (
    <>
      <style>{`
        /* ── Desktop icon hover ── */
        .prw-icon-btn:hover { background: #f1f5f9 !important; }
        .prw-nav-cat-link:hover { color: #1565C0 !important; border-bottom-color: #1565C0 !important; }

        /* ── Drawer hover ── */
        .prw-drawer-item:hover { background: #f8fafc; }

        /* ─────────────────────────────────────────────
           RESPONSIVE — hide/show blocks
        ───────────────────────────────────────────── */

        /* Desktop-only: search bar + icon labels + cat row */
        .nb-desktop-search { display: flex; }
        .nb-icon-label     { display: block; }
        .nb-cat-row        { display: block; }

        /* Mobile-only: compact bag icon shown inline */
        .nb-mobile-bag  { display: none; }
        .nb-desktop-icons { display: flex; }

        @media (max-width: 767px) {
          /* Hide desktop search bar (inline in top row) */
          .nb-desktop-search { display: none !important; }

          /* Hide desktop icon group */
          .nb-desktop-icons  { display: none !important; }

          /* Show mobile bag icon */
          .nb-mobile-bag { display: flex !important; }

          /* Hide category nav */
          .nb-cat-row { display: none !important; }

          /* Compact mobile header height */
          .nb-top-inner { height: 52px !important; }

          /* Compact mobile search bar */
          .nb-mobile-search-bar { display: flex !important; }
        }

        /* Hide mobile search bar by default */
        .nb-mobile-search-bar { display: none; }
      `}</style>

      <header style={{ ...nb.header, boxShadow: scrolled ? "0 2px 12px rgba(26,42,74,.1)" : "0 1px 0 #e5e7eb" }}>

        {/* ── Top row ── */}
        <div style={nb.topRow}>
          <div className="nb-top-inner" style={nb.inner}>

            {/* Logo */}
            <Link href="/" style={nb.logo}>
              <img
                src={PrinceLogo}
                alt="Prince Rainwear"
                style={{ height: 36, width: "auto", display: "block", objectFit: "contain", background: "none" }}
              />
            </Link>

            {/* Desktop search bar */}
            <div className="nb-desktop-search" style={nb.searchWrap}>
              <Search size={16} style={nb.searchIcon} />
              <input
                ref={desktopSearchRef}
                value={searchVal}
                onChange={(e) => setSearchVal(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && doSearch()}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 150)}
                placeholder="Search raincoats, ponchos, accessories..."
                style={nb.searchInput}
              />
              {searchVal
                ? <button onClick={() => setSearchVal("")} style={nb.searchClear}><X size={14} /></button>
                : <button style={nb.micBtn} aria-label="Voice search" tabIndex={-1}><Mic size={14} /></button>
              }
              {/* Autocomplete dropdown */}
              {showDrop && (
                <div ref={dropdownRef} style={nb.dropdown}>
                  {filteredSuggestions.map((s) => (
                    <button
                      key={s}
                      style={nb.dropItem}
                      onMouseDown={() => { setSearchVal(s); setSearchFocused(false); window.location.href = `/products?q=${encodeURIComponent(s)}`; }}
                    >
                      <Search size={13} style={{ color: "#9ca3af", flexShrink: 0 }} />
                      <span>{s}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Desktop icon group */}
            <div className="nb-desktop-icons" style={nb.icons}>
              <Link href="/products" style={{ ...nb.iconBtn, textDecoration: "none" }} aria-label="Wishlist">
                <div style={{ position: "relative" }}>
                  <Heart size={20} color="#1A2A4A" />
                  {wishCount > 0 && <span style={nb.badge}>{wishCount}</span>}
                </div>
                <span className="nb-icon-label" style={nb.iconLabel}>Wishlist</span>
              </Link>

              <button className="prw-icon-btn" style={nb.iconBtn} aria-label="Profile">
                <User size={20} />
                <span className="nb-icon-label" style={nb.iconLabel}>Profile</span>
              </button>

              <button className="prw-icon-btn" onClick={openCart} style={nb.iconBtn} aria-label="Bag">
                <div style={{ position: "relative" }}>
                  <ShoppingBag size={20} />
                  {itemCount > 0 && <span style={nb.badge}>{itemCount}</span>}
                </div>
                <span className="nb-icon-label" style={nb.iconLabel}>Bag</span>
              </button>
            </div>

            {/* Mobile: only Bag icon */}
            <div className="nb-mobile-bag" style={{ alignItems: "center", gap: 6, marginLeft: "auto" }}>
              <button onClick={openCart} style={{ ...nb.iconBtn, padding: "6px 8px" }} aria-label="Bag">
                <div style={{ position: "relative" }}>
                  <ShoppingBag size={22} color="#1A2A4A" />
                  {itemCount > 0 && <span style={nb.badge}>{itemCount}</span>}
                </div>
              </button>
            </div>
          </div>

          {/* Mobile search bar — pill shape, full width */}
          <div className="nb-mobile-search-bar" style={nb.mobileSearchBar}>
            <div style={nb.mobilePill}>
              <Search size={15} style={{ color: "#9ca3af", flexShrink: 0 }} />
              <input
                ref={mobileSearchRef}
                value={searchVal}
                onChange={(e) => setSearchVal(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") doSearch(); }}
                placeholder="Search raincoats, ponchos, accessories..."
                style={nb.mobileInput}
              />
              {searchVal && (
                <button onClick={() => setSearchVal("")} style={{ background: "none", border: "none", cursor: "pointer", color: "#9ca3af", display: "flex", padding: 2 }}><X size={14} /></button>
              )}
            </div>
          </div>
        </div>

        {/* ── Category nav (desktop only) ── */}
        <nav className="nb-cat-row" style={nb.catRow}>
          <div style={nb.catInner}>
            {CATEGORIES.map((cat) => (
              <Link
                key={cat}
                href={`/products?category=${cat}`}
                className="prw-nav-cat-link"
                style={{
                  ...nb.catLink,
                  borderBottom: location.includes(`category=${cat}`) ? "2px solid #1565C0" : "2px solid transparent",
                  color: location.includes(`category=${cat}`) ? "#1565C0" : "#374151",
                  fontWeight: location.includes(`category=${cat}`) ? 700 : 500,
                }}
              >
                {cat}
              </Link>
            ))}
            <Link href="/products" className="prw-nav-cat-link" style={{ ...nb.catLink, color: "#059669", fontWeight: 600, borderBottom: "2px solid transparent" }}>
              🔥 Sale
            </Link>
          </div>
        </nav>
      </header>

      {/* ── Cart drawer ── */}
      {isOpen && (
        <>
          <div style={nb.drawerOverlay} onClick={closeCart} />
          <aside style={nb.drawer}>
            <div style={nb.drawerHeader}>
              <h2 style={nb.drawerTitle}>My Bag ({itemCount})</h2>
              <button onClick={closeCart} style={{ background: "none", border: "none", cursor: "pointer", color: "#6b7280", display: "flex", padding: 4 }}>
                <X size={20} />
              </button>
            </div>

            {items.length === 0 ? (
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", flex: 1, gap: 12, color: "#9ca3af" }}>
                <ShoppingBag size={48} strokeWidth={1.2} />
                <p style={{ margin: 0, fontSize: 15, fontWeight: 600 }}>Your bag is empty</p>
                <button onClick={closeCart} style={{ padding: "10px 24px", background: "#1565C0", color: "#fff", border: "none", borderRadius: 8, fontWeight: 700, cursor: "pointer", fontSize: 14, fontFamily: "inherit" }}>
                  Continue Shopping
                </button>
              </div>
            ) : (
              <>
                <div style={{ flex: 1, overflowY: "auto", padding: "12px 0" }}>
                  {items.map((item) => (
                    <div key={`${item.productId}-${item.size}`} className="prw-drawer-item" style={nb.drawerItem}>
                      <img src={item.image || "https://placehold.co/72x90/A8D8EA/1A2A4A?text=☂"} alt={item.name} style={nb.drawerImg} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <p style={{ margin: "0 0 2px", fontWeight: 700, fontSize: 13, color: "#1A2A4A", lineHeight: 1.3, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{item.name}</p>
                        <p style={{ margin: "0 0 8px", fontSize: 12, color: "#9ca3af" }}>Size: {item.size} · ₹{item.price.toLocaleString("en-IN")}</p>
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                          <div style={{ display: "flex", alignItems: "center", border: "1px solid #e5e7eb", borderRadius: 6, overflow: "hidden" }}>
                            <button style={{ width: 28, height: 28, background: "#f8fafc", border: "none", cursor: "pointer", fontSize: 16, display: "flex", alignItems: "center", justifyContent: "center" }} onClick={() => updateQty(item.productId, item.size, item.quantity - 1)}>−</button>
                            <span style={{ width: 28, textAlign: "center", fontSize: 13, fontWeight: 700 }}>{item.quantity}</span>
                            <button style={{ width: 28, height: 28, background: "#f8fafc", border: "none", cursor: "pointer", fontSize: 16, display: "flex", alignItems: "center", justifyContent: "center" }} onClick={() => updateQty(item.productId, item.size, item.quantity + 1)}>+</button>
                          </div>
                          <button onClick={() => removeItem(item.productId, item.size)} style={{ background: "none", border: "none", cursor: "pointer", color: "#9ca3af", fontSize: 12, textDecoration: "underline", fontFamily: "inherit" }}>Remove</button>
                        </div>
                      </div>
                      <p style={{ margin: 0, fontWeight: 800, fontSize: 14, color: "#1565C0", flexShrink: 0, alignSelf: "flex-start" }}>₹{(item.price * item.quantity).toLocaleString("en-IN")}</p>
                    </div>
                  ))}
                </div>
                <div style={nb.drawerFooter}>
                  {summary.shipping === 0
                    ? <p style={{ margin: "0 0 10px", fontSize: 13, color: "#059669", fontWeight: 600 }}>🎉 Free delivery applied!</p>
                    : <p style={{ margin: "0 0 10px", fontSize: 13, color: "#6b7280" }}>Add ₹{(999 - summary.subtotal).toLocaleString("en-IN")} more for free delivery</p>}
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4, fontSize: 14, color: "#374151" }}>
                    <span>Subtotal</span><span>₹{summary.subtotal.toLocaleString("en-IN")}</span>
                  </div>
                  {summary.discountAmount > 0 && (
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4, fontSize: 14, color: "#059669" }}>
                      <span>Discount</span><span>−₹{summary.discountAmount.toLocaleString("en-IN")}</span>
                    </div>
                  )}
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 14, fontSize: 16, fontWeight: 800, color: "#1A2A4A" }}>
                    <span>Total</span><span>₹{summary.total.toLocaleString("en-IN")}</span>
                  </div>
                  <Link href="/checkout" onClick={closeCart} style={{ display: "block", textAlign: "center", padding: "14px", background: "#1565C0", color: "#fff", borderRadius: 8, fontWeight: 700, fontSize: 15, textDecoration: "none" }}>
                    Place Order →
                  </Link>
                  <Link href="/cart" onClick={closeCart} style={{ display: "block", textAlign: "center", padding: "10px", marginTop: 8, color: "#1565C0", fontWeight: 600, fontSize: 13, textDecoration: "none" }}>
                    View Full Cart
                  </Link>
                </div>
              </>
            )}
          </aside>
        </>
      )}
    </>
  );
}

const nb: Record<string, React.CSSProperties> = {
  header:     { position: "sticky", top: 0, zIndex: 100, background: "#fff", fontFamily: "'DM Sans', sans-serif" },

  topRow:     { borderBottom: "1px solid #f1f5f9" },
  inner:      { maxWidth: 1280, margin: "0 auto", padding: "0 20px", height: 64, display: "flex", alignItems: "center", gap: 16 },

  logo:       { display: "flex", alignItems: "center", gap: 8, textDecoration: "none", flexShrink: 0 },
  logoText:   { margin: 0, fontWeight: 900, fontSize: 12, color: "#1A2A4A", letterSpacing: "2px", lineHeight: 1 },
  logoSub:    { margin: 0, fontSize: 9, color: "#A8D8EA", letterSpacing: "1.5px", fontWeight: 700 },

  searchWrap:  { flex: 1, position: "relative", display: "flex", alignItems: "center", maxWidth: 560 },
  searchIcon:  { position: "absolute", left: 14, color: "#9ca3af", pointerEvents: "none", zIndex: 1 },
  searchInput: { width: "100%", height: 42, paddingLeft: 40, paddingRight: 42, border: "1.5px solid #d1d5db", borderRadius: 24, fontSize: 14, outline: "none", fontFamily: "inherit", background: "#fff", color: "#1A2A4A", boxSizing: "border-box" },
  searchClear: { position: "absolute", right: 12, background: "none", border: "none", cursor: "pointer", color: "#9ca3af", display: "flex", padding: 2 },
  micBtn:      { position: "absolute", right: 12, background: "none", border: "none", cursor: "pointer", color: "#9ca3af", display: "flex", padding: 2 },
  dropdown:    { position: "absolute", top: "calc(100% + 6px)", left: 0, right: 0, background: "#fff", border: "1px solid #e5e7eb", borderRadius: 12, boxShadow: "0 8px 24px rgba(0,0,0,.12)", zIndex: 500, overflow: "hidden" },
  dropItem:    { display: "flex", alignItems: "center", gap: 10, width: "100%", padding: "11px 16px", background: "none", border: "none", cursor: "pointer", fontSize: 14, color: "#374151", textAlign: "left" as const, fontFamily: "inherit" },

  icons:      { display: "flex", alignItems: "center", gap: 4, flexShrink: 0 },
  iconBtn:    { display: "flex", flexDirection: "column", alignItems: "center", gap: 2, padding: "6px 10px", background: "none", border: "none", cursor: "pointer", borderRadius: 6, color: "#1A2A4A", transition: "background .15s", textDecoration: "none" },
  iconLabel:  { fontSize: 10, fontWeight: 600, color: "#374151", whiteSpace: "nowrap" },
  badge:      { position: "absolute", top: -5, right: -6, background: "#1565C0", color: "#fff", fontSize: 9, fontWeight: 800, width: 16, height: 16, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center" },

  mobileSearchBar: { padding: "8px 16px 10px", background: "#fff", borderTop: "1px solid #f1f5f9", boxSizing: "border-box" as const, width: "100%" },
  mobilePill:      { display: "flex", alignItems: "center", gap: 8, background: "#fff", border: "1px solid #e0e0e0", borderRadius: 25, padding: "0 16px", height: 48, width: "100%", boxSizing: "border-box" as const },
  mobileInput:     { flex: 1, border: "none", outline: "none", fontSize: 16, background: "transparent", fontFamily: "inherit", color: "#1A2A4A", minWidth: 0 },

  catRow:     { borderBottom: "1px solid #f1f5f9" },
  catInner:   { maxWidth: 1280, margin: "0 auto", padding: "0 20px", display: "flex", alignItems: "center", overflowX: "auto", scrollbarWidth: "none" },
  catLink:    { display: "inline-flex", padding: "10px 18px", fontSize: 13, fontWeight: 500, textDecoration: "none", color: "#374151", whiteSpace: "nowrap", transition: "all .15s", marginBottom: -1 },

  drawerOverlay: { position: "fixed", inset: 0, background: "rgba(0,0,0,.4)", zIndex: 200, backdropFilter: "blur(1px)" },
  drawer:        { position: "fixed", top: 0, right: 0, bottom: 0, width: 380, background: "#fff", zIndex: 201, display: "flex", flexDirection: "column", boxShadow: "-4px 0 24px rgba(0,0,0,.12)" },
  drawerHeader:  { padding: "18px 20px", borderBottom: "1px solid #e5e7eb", display: "flex", justifyContent: "space-between", alignItems: "center", flexShrink: 0 },
  drawerTitle:   { margin: 0, fontFamily: "'Playfair Display', serif", fontSize: 18, fontWeight: 700, color: "#1A2A4A" },
  drawerItem:    { display: "flex", gap: 12, padding: "14px 20px", borderBottom: "1px solid #f8fafc", alignItems: "flex-start", transition: "background .12s", cursor: "default" },
  drawerImg:     { width: 72, height: 88, objectFit: "cover", borderRadius: 6, border: "1px solid #e5e7eb", flexShrink: 0 },
  drawerFooter:  { padding: "16px 20px 20px", borderTop: "1px solid #e5e7eb", flexShrink: 0 },
};
