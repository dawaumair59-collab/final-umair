import { useState, useEffect, useCallback } from "react";
import { Helmet } from "react-helmet-async";
import { useSearch, Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import {
  SlidersHorizontal, X, Heart, ShoppingCart,
  ChevronLeft, ChevronRight, ChevronDown, Search,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

const API_BASE   = import.meta.env.VITE_API_URL ?? "/api";
const PAGE_SIZE  = 12;
const CATEGORIES = ["Men", "Women", "Kids", "Ponchos", "Accessories"];
const SIZES      = ["S", "M", "L", "XL", "XXL", "XXXL"];

interface Product {
  _id: string;
  name: string;
  price: number;
  discountPrice?: number;
  images: string[];
  category: string;
  sizes?: string[];
  rating?: number;
  reviewCount?: number;
  badge?: string;
  isFeatured?: boolean;
  createdAt?: string;
}

interface ApiResponse {
  products: Product[];
  total: number;
  page: number;
  pages: number;
}

type SortKey = "newest" | "price_asc" | "price_desc" | "popular";

const SORT_LABELS: Record<SortKey, string> = {
  newest:     "Newest First",
  price_asc:  "Price: Low to High",
  price_desc: "Price: High to Low",
  popular:    "Most Popular",
};

// ─── Skeleton ────────────────────────────────────────────────────────────────
function ProductSkeleton() {
  return (
    <div style={s.card}>
      <div style={{ paddingBottom: "115%", background: "#f3f4f6", animation: "prw-pulse 1.4s ease-in-out infinite" }} />
      <div style={{ padding: "14px 16px 16px", display: "flex", flexDirection: "column", gap: 8 }}>
        <div style={{ height: 10, width: "40%", background: "#e5e7eb", borderRadius: 4 }} />
        <div style={{ height: 15, background: "#e5e7eb", borderRadius: 4 }} />
        <div style={{ height: 15, width: "60%", background: "#e5e7eb", borderRadius: 4 }} />
        <div style={{ height: 18, width: "35%", background: "#e5e7eb", borderRadius: 4, marginTop: 4 }} />
      </div>
    </div>
  );
}

// ─── Product Card ─────────────────────────────────────────────────────────────
function ProductCard({ product }: { product: Product }) {
  const { addItem, openCart } = useCart();
  const { toggle, has }       = useWishlist();
  const img      = product.images?.[0] ?? `https://placehold.co/400x480/A8D8EA/1A2A4A?text=${encodeURIComponent(product.name)}`;
  const isWished = has(product._id);
  const discount = product.discountPrice && product.discountPrice < product.price;
  const pct      = discount ? Math.round((1 - product.discountPrice! / product.price) * 100) : 0;

  return (
    <div style={s.card} className="prw-card">
      {/* Image box */}
      <div style={s.imgBox}>
        <img src={img} alt={product.name} style={s.img} loading="lazy" />

        {/* Badges */}
        <div style={s.badgeRow}>
          {product.badge && <span style={s.badge}>{product.badge}</span>}
          {pct > 0 && <span style={{ ...s.badge, background: "#059669" }}>{pct}% OFF</span>}
        </div>

        {/* Wishlist */}
        <button
          onClick={(e) => { e.preventDefault(); toggle({ productId: product._id, name: product.name, price: product.price, image: img }); }}
          style={{ ...s.wishBtn, color: isWished ? "#ef4444" : "#fff", background: isWished ? "rgba(255,255,255,.9)" : "rgba(0,0,0,.32)" }}
          aria-label={isWished ? "Remove from wishlist" : "Add to wishlist"}
        >
          <Heart size={16} fill={isWished ? "#ef4444" : "none"} stroke={isWished ? "#ef4444" : "#fff"} />
        </button>

        {/* Quick add overlay */}
        <button
          className="prw-quick-add"
          onClick={() => { addItem({ productId: product._id, name: product.name, price: product.discountPrice ?? product.price, image: img, size: "M", quantity: 1 }); openCart(); }}
          style={s.quickAdd}
        >
          <ShoppingCart size={14} style={{ marginRight: 5 }} />
          Quick Add
        </button>
      </div>

      {/* Info */}
      <div style={s.info}>
        <p style={s.catLabel}>{product.category}</p>
        <Link href={`/products/${product._id}`} style={s.productName}>{product.name}</Link>
        <div style={s.priceRow}>
          <span style={s.price}>₹{(product.discountPrice ?? product.price).toLocaleString("en-IN")}</span>
          {discount && <span style={s.oldPrice}>₹{product.price.toLocaleString("en-IN")}</span>}
          {pct > 0 && <span style={s.pctSave}>{pct}% off</span>}
        </div>
        {product.sizes && product.sizes.length > 0 && (
          <div style={s.sizeChips}>
            {product.sizes.slice(0, 5).map((sz) => (
              <span key={sz} style={s.sizeChip}>{sz}</span>
            ))}
            {product.sizes.length > 5 && <span style={{ ...s.sizeChip, color: "#9ca3af", borderColor: "#e5e7eb" }}>+{product.sizes.length - 5}</span>}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Price Range Slider ───────────────────────────────────────────────────────
function PriceSlider({ min, max, value, onChange }: {
  min: number; max: number; value: [number, number];
  onChange: (v: [number, number]) => void;
}) {
  const pct = (v: number) => ((v - min) / (max - min)) * 100;
  return (
    <div style={{ padding: "8px 0" }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10, fontSize: 13, color: "#374151", fontWeight: 600 }}>
        <span>₹{value[0].toLocaleString("en-IN")}</span>
        <span>₹{value[1].toLocaleString("en-IN")}</span>
      </div>
      <div style={{ position: "relative", height: 4, background: "#e5e7eb", borderRadius: 4, margin: "12px 0" }}>
        <div style={{ position: "absolute", left: `${pct(value[0])}%`, right: `${100 - pct(value[1])}%`, height: "100%", background: "#1565C0", borderRadius: 4 }} />
        <input type="range" min={min} max={max} step={100} value={value[0]}
          onChange={(e) => { const v = +e.target.value; if (v < value[1]) onChange([v, value[1]]); }}
          style={s.rangeInput}
        />
        <input type="range" min={min} max={max} step={100} value={value[1]}
          onChange={(e) => { const v = +e.target.value; if (v > value[0]) onChange([value[0], v]); }}
          style={s.rangeInput}
        />
      </div>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function ProductList() {
  const search   = useSearch();
  const params   = new URLSearchParams(search);
  const urlCat   = params.get("category") ?? "";
  const urlQ     = params.get("q") ?? "";

  const [category,   setCategory]   = useState(() => CATEGORIES.find((c) => c.toLowerCase() === urlCat.toLowerCase()) ?? "");
  const [sort,       setSort]       = useState<SortKey>("newest");
  const [page,       setPage]       = useState(1);
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 5000]);
  const [sizes,      setSizes]      = useState<string[]>([]);
  const [searchQ,    setSearchQ]    = useState(urlQ);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [sortOpen,   setSortOpen]   = useState(false);

  // Sync URL → state
  useEffect(() => {
    const p   = new URLSearchParams(search);
    const cat = p.get("category") ?? "";
    setCategory(CATEGORIES.find((c) => c.toLowerCase() === cat.toLowerCase()) ?? "");
    setSearchQ(p.get("q") ?? "");
    setPage(1);
  }, [search]);

  // Reset page on filter change
  useEffect(() => { setPage(1); }, [category, sort, priceRange, sizes, searchQ]);

  const buildQuery = useCallback(() => {
    const q = new URLSearchParams();
    if (category)          q.set("category", category);
    if (searchQ)           q.set("q", searchQ);
    if (sizes.length > 0) q.set("sizes", sizes.join(","));
    q.set("minPrice", String(priceRange[0]));
    q.set("maxPrice", String(priceRange[1]));
    q.set("sort", sort);
    q.set("page", String(page));
    q.set("limit", String(PAGE_SIZE));
    return q.toString();
  }, [category, searchQ, sizes, priceRange, sort, page]);

  const { data, isLoading, isFetching } = useQuery<ApiResponse>({
    queryKey: ["products", category, searchQ, sizes, priceRange, sort, page],
    queryFn: () => fetch(`${API_BASE}/products?${buildQuery()}`).then((r) => r.json()),
    placeholderData: (prev) => prev,
  });

  const products = data?.products ?? [];
  const total    = data?.total ?? 0;
  const pages    = data?.pages ?? 1;

  function toggleSize(sz: string) {
    setSizes((prev) => prev.includes(sz) ? prev.filter((s) => s !== sz) : [...prev, sz]);
  }

  const activeFilters = sizes.length + (priceRange[0] > 0 || priceRange[1] < 5000 ? 1 : 0);
  const pageTitle = category || (searchQ ? `Results for "${searchQ}"` : "All Products");

  const SITE_URL = "https://www.princerainwear.in";
  const CAT_META: Record<string, { title: string; desc: string }> = {
    Men:         { title: "Men's Rainwear",   desc: "Shop waterproof raincoats, jackets and ponchos for men. Durable, stylish and built for Indian monsoons." },
    Women:       { title: "Women's Rainwear", desc: "Explore our collection of stylish raincoats and ponchos for women — lightweight, waterproof and fashionable." },
    Kids:        { title: "Kids' Rainwear",   desc: "Keep your little ones dry and happy with our colourful waterproof raincoats and ponchos for kids." },
    Ponchos:     { title: "Rain Ponchos",     desc: "Lightweight and packable rain ponchos for men, women and kids. Perfect for travel and the outdoors." },
    Accessories: { title: "Rain Accessories", desc: "Waterproof bags, umbrella sets and rain accessories to complete your monsoon wardrobe." },
  };

  const meta = category && CAT_META[category]
    ? CAT_META[category]
    : searchQ
      ? { title: `Search: "${searchQ}"`, desc: `Browse rainwear matching "${searchQ}" on Prince Rainwear.` }
      : { title: "All Rainwear Products", desc: "Browse our full collection of waterproof raincoats, ponchos and accessories for Men, Women and Kids." };

  const pageUrl = `${SITE_URL}/products${category ? `?category=${category}` : ""}`;

  // ── Filter Sidebar content ──
  const FilterPanel = () => (
    <div>
      {/* Category */}
      <div style={s.filterSection}>
        <p style={s.filterHead}>Category</p>
        <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
          <button onClick={() => setCategory("")} style={{ ...s.filterBtn, fontWeight: category === "" ? 700 : 400, color: category === "" ? "#1565C0" : "#374151", background: category === "" ? "#EFF6FF" : "transparent" }}>
            All Products
          </button>
          {CATEGORIES.map((c) => (
            <button key={c} onClick={() => setCategory(c)} style={{ ...s.filterBtn, fontWeight: category === c ? 700 : 400, color: category === c ? "#1565C0" : "#374151", background: category === c ? "#EFF6FF" : "transparent" }}>
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Price range */}
      <div style={s.filterSection}>
        <p style={s.filterHead}>Price Range</p>
        <PriceSlider min={0} max={5000} value={priceRange} onChange={setPriceRange} />
      </div>

      {/* Sizes */}
      <div style={s.filterSection}>
        <p style={s.filterHead}>Size</p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {SIZES.map((sz) => (
            <button key={sz} onClick={() => toggleSize(sz)} style={{ ...s.sizeFilterBtn, background: sizes.includes(sz) ? "#1565C0" : "#fff", color: sizes.includes(sz) ? "#fff" : "#374151", borderColor: sizes.includes(sz) ? "#1565C0" : "#d1d5db" }}>
              {sz}
            </button>
          ))}
        </div>
      </div>

      {activeFilters > 0 && (
        <button onClick={() => { setPriceRange([0, 5000]); setSizes([]); }} style={s.resetBtn}>
          ✕ Clear Filters ({activeFilters})
        </button>
      )}
    </div>
  );

  return (
    <div style={s.page}>
      <Helmet>
        <title>{meta.title} — Prince Rainwear</title>
        <meta name="description" content={meta.desc} />
        <link rel="canonical" href={pageUrl} />
        <meta property="og:type"        content="website" />
        <meta property="og:url"         content={pageUrl} />
        <meta property="og:title"       content={`${meta.title} — Prince Rainwear`} />
        <meta property="og:description" content={meta.desc} />
        <meta property="og:site_name"   content="Prince Rainwear" />
        <meta name="twitter:card"        content="summary" />
        <meta name="twitter:title"       content={`${meta.title} — Prince Rainwear`} />
        <meta name="twitter:description" content={meta.desc} />
      </Helmet>

      <style>{`
        @keyframes prw-pulse { 0%,100%{opacity:1} 50%{opacity:.45} }
        .prw-card { transition: box-shadow .25s, transform .25s; }
        .prw-card:hover { box-shadow: 0 8px 24px rgba(26,42,74,.12); transform: translateY(-2px); }
        .prw-card:hover .prw-quick-add { opacity: 1 !important; }
        input[type=range] { -webkit-appearance: none; appearance: none; }
        input[type=range]::-webkit-slider-thumb { -webkit-appearance: none; appearance: none; width: 18px; height: 18px; border-radius: 50%; background: #1565C0; cursor: pointer; border: 2px solid #fff; box-shadow: 0 0 0 2px #1565C0; margin-top: -7px; }
        input[type=range]::-webkit-slider-runnable-track { height: 4px; background: transparent; border-radius: 4px; }
        input[type=range]:focus { outline: none; }
        .prw-filter-btn:hover { background: #f8fafc; }
        .prw-sort-opt:hover { background: #f8fafc; }
      `}</style>

      <Navbar />

      {/* ── Breadcrumb ── */}
      <div style={s.breadBar}>
        <div style={s.breadInner}>
          <Link href="/" style={s.breadLink}>Home</Link>
          <span style={s.breadSep}>›</span>
          {category ? (
            <>
              <Link href="/products" style={s.breadLink}>All Products</Link>
              <span style={s.breadSep}>›</span>
              <span style={s.breadCurrent}>{category}</span>
            </>
          ) : searchQ ? (
            <>
              <Link href="/products" style={s.breadLink}>All Products</Link>
              <span style={s.breadSep}>›</span>
              <span style={s.breadCurrent}>"{searchQ}"</span>
            </>
          ) : (
            <span style={s.breadCurrent}>All Products</span>
          )}
        </div>
      </div>

      <div style={s.body} className="prw-pl-body">
        {/* ── Desktop Sidebar ── */}
        <aside style={s.sidebar} className="prw-pl-sidebar">
          <div style={s.sidebarHeader}>
            <p style={s.sidebarTitle}>Filters</p>
            {activeFilters > 0 && (
              <span style={s.filterCount}>{activeFilters}</span>
            )}
          </div>
          <FilterPanel />
        </aside>

        {/* ── Main Content ── */}
        <main style={s.main}>
          {/* Header row */}
          <div style={s.mainHeader}>
            <div>
              <h1 style={s.pageTitle}>{pageTitle}</h1>
              <p style={s.countLabel}>
                {isLoading ? "Loading…" : `${total} product${total !== 1 ? "s" : ""} found`}
              </p>
            </div>
            <div style={s.headerRight}>
              {/* Search */}
              <div style={s.searchWrap}>
                <Search size={14} style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)", color: "#9ca3af" }} />
                <input
                  value={searchQ}
                  onChange={(e) => setSearchQ(e.target.value)}
                  placeholder="Search products…"
                  style={s.searchInput}
                />
              </div>

              {/* Mobile filter trigger */}
              <button onClick={() => setDrawerOpen(true)} style={s.mobileFilterBtn} className="prw-pl-mfb">
                <SlidersHorizontal size={15} />
                Filters {activeFilters > 0 && <span style={s.filterBadge}>{activeFilters}</span>}
              </button>

              {/* Sort */}
              <div style={{ position: "relative" }}>
                <button onClick={() => setSortOpen((v) => !v)} style={s.sortBtn}>
                  {SORT_LABELS[sort]} <ChevronDown size={14} />
                </button>
                {sortOpen && (
                  <div style={s.sortMenu}>
                    {(Object.keys(SORT_LABELS) as SortKey[]).map((key) => (
                      <button
                        key={key}
                        className="prw-sort-opt"
                        onClick={() => { setSort(key); setSortOpen(false); }}
                        style={{ ...s.sortOption, fontWeight: sort === key ? 700 : 400, color: sort === key ? "#1565C0" : "#374151" }}
                      >
                        {sort === key && "✓ "}{SORT_LABELS[key]}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Active filter chips */}
          {(category || sizes.length > 0 || priceRange[0] > 0 || priceRange[1] < 5000) && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 16 }}>
              {category && (
                <span style={s.filterChip}>
                  {category}
                  <button onClick={() => setCategory("")} style={s.chipX}>×</button>
                </span>
              )}
              {sizes.map((sz) => (
                <span key={sz} style={s.filterChip}>
                  Size: {sz}
                  <button onClick={() => toggleSize(sz)} style={s.chipX}>×</button>
                </span>
              ))}
              {(priceRange[0] > 0 || priceRange[1] < 5000) && (
                <span style={s.filterChip}>
                  ₹{priceRange[0]}–₹{priceRange[1]}
                  <button onClick={() => setPriceRange([0, 5000])} style={s.chipX}>×</button>
                </span>
              )}
              <button onClick={() => { setCategory(""); setPriceRange([0, 5000]); setSizes([]); setSearchQ(""); }} style={s.clearAllBtn}>
                Clear All
              </button>
            </div>
          )}

          {/* Product Grid */}
          {isLoading ? (
            <div style={s.grid} className="prw-pl-grid">
              {Array.from({ length: PAGE_SIZE }).map((_, i) => <ProductSkeleton key={i} />)}
            </div>
          ) : products.length === 0 ? (
            <div style={s.empty}>
              <span style={{ fontSize: 52 }}>☂</span>
              <p style={{ fontSize: 18, fontWeight: 700, margin: "12px 0 4px" }}>No products found</p>
              <p style={{ color: "#6b7280", fontSize: 14 }}>Try changing your filters or search term</p>
              <button onClick={() => { setPriceRange([0, 5000]); setSizes([]); setSearchQ(""); }} style={s.emptyReset}>
                Reset all filters
              </button>
            </div>
          ) : (
            <div style={{ ...s.grid, opacity: isFetching ? 0.6 : 1, transition: "opacity 0.2s" }} className="prw-pl-grid">
              {products.map((p) => <ProductCard key={p._id} product={p} />)}
            </div>
          )}

          {/* Pagination */}
          {pages > 1 && (
            <div style={s.pagination}>
              <button disabled={page === 1} onClick={() => setPage((p) => p - 1)} style={{ ...s.pageBtn, opacity: page === 1 ? 0.4 : 1 }}>
                <ChevronLeft size={16} />
              </button>

              {Array.from({ length: pages }, (_, i) => i + 1)
                .filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 2)
                .reduce<(number | "…")[]>((acc, n, i, arr) => {
                  if (i > 0 && n - (arr[i - 1] as number) > 1) acc.push("…");
                  acc.push(n);
                  return acc;
                }, [])
                .map((n, i) =>
                  n === "…" ? (
                    <span key={`ellipsis-${i}`} style={s.pageEllipsis}>…</span>
                  ) : (
                    <button key={n} onClick={() => setPage(n as number)} style={{ ...s.pageBtn, ...(n === page ? s.pageActive : {}) }}>
                      {n}
                    </button>
                  )
                )}

              <button disabled={page === pages} onClick={() => setPage((p) => p + 1)} style={{ ...s.pageBtn, opacity: page === pages ? 0.4 : 1 }}>
                <ChevronRight size={16} />
              </button>
            </div>
          )}
        </main>
      </div>

      {/* ── Mobile Filter Drawer ── */}
      {drawerOpen && (
        <>
          <div style={s.overlay} onClick={() => setDrawerOpen(false)} />
          <div style={s.drawer} className="prw-pl-drawer">
            <div style={s.drawerHead}>
              <span style={{ fontWeight: 700, fontSize: 17, color: "#1A2A4A" }}>Filters</span>
              <button onClick={() => setDrawerOpen(false)} style={{ background: "none", border: "none", cursor: "pointer", color: "#6b7280", display: "flex" }}><X size={20} /></button>
            </div>
            <div style={{ overflowY: "auto", flex: 1, padding: "0 20px" }}>
              <FilterPanel />
            </div>
            <div style={{ padding: "16px 20px", borderTop: "1px solid #e5e7eb" }}>
              <button onClick={() => setDrawerOpen(false)} style={s.applyBtn}>Show {total} Products</button>
            </div>
          </div>
        </>
      )}

      <Footer />
    </div>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────
const s: Record<string, React.CSSProperties> = {
  page: { fontFamily: "'DM Sans', sans-serif", color: "#1A2A4A", minHeight: "100vh", background: "#f8fafc" },

  breadBar:    { background: "#fff", borderBottom: "1px solid #f1f5f9" },
  breadInner:  { maxWidth: 1260, margin: "0 auto", padding: "11px 24px", display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "#6b7280" },
  breadLink:   { color: "#1565C0", textDecoration: "none", fontWeight: 500 },
  breadSep:    { color: "#d1d5db", fontSize: 15 },
  breadCurrent:{ color: "#1A2A4A", fontWeight: 600 },

  body:    { maxWidth: 1260, margin: "0 auto", padding: "28px 24px 60px", display: "grid", gridTemplateColumns: "240px 1fr", gap: 24, alignItems: "start" },
  sidebar: { background: "#fff", borderRadius: 14, border: "1.5px solid #e5e7eb", padding: "20px", position: "sticky", top: 80 },
  sidebarHeader: { display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 },
  sidebarTitle: { margin: 0, fontWeight: 800, fontSize: 16, color: "#1A2A4A" },
  filterCount:  { background: "#1565C0", color: "#fff", fontSize: 10, fontWeight: 800, width: 18, height: 18, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center" },

  filterSection: { borderBottom: "1px solid #f1f5f9", paddingBottom: 16, marginBottom: 16 },
  filterHead:    { margin: "0 0 10px", fontWeight: 700, fontSize: 13, color: "#1A2A4A", textTransform: "uppercase", letterSpacing: "0.6px" },
  filterBtn:     { display: "block", width: "100%", padding: "8px 10px", background: "transparent", border: "none", textAlign: "left", fontSize: 13, cursor: "pointer", borderRadius: 6, color: "#374151", transition: "all .15s", fontFamily: "inherit" },
  sizeFilterBtn: { padding: "6px 12px", border: "1.5px solid", borderRadius: 6, fontSize: 13, fontWeight: 600, cursor: "pointer", transition: "all .15s", fontFamily: "inherit" },
  resetBtn:      { display: "block", width: "100%", padding: "10px", background: "#FEF2F2", color: "#b91c1c", border: "1px solid #fecaca", borderRadius: 8, fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" },
  rangeInput:    { position: "absolute", width: "100%", top: 0, left: 0, height: 4, background: "transparent", border: "none", cursor: "pointer" },

  main:       { minWidth: 0 },
  mainHeader: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16, gap: 12, flexWrap: "wrap" },
  pageTitle:  { fontFamily: "'Playfair Display', serif", fontSize: 26, fontWeight: 700, margin: "0 0 4px", color: "#1A2A4A" },
  countLabel: { fontSize: 13, color: "#6b7280", margin: 0 },
  headerRight:{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" },

  searchWrap:  { position: "relative", display: "flex", alignItems: "center" },
  searchInput: { padding: "9px 12px 9px 32px", border: "1.5px solid #d1d5db", borderRadius: 8, fontSize: 13, outline: "none", width: 200, background: "#fff", color: "#1A2A4A", fontFamily: "inherit" },

  mobileFilterBtn: { display: "none", alignItems: "center", gap: 6, padding: "9px 14px", background: "#fff", border: "1.5px solid #d1d5db", borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: "pointer", color: "#374151" },
  filterBadge:     { background: "#1565C0", color: "#fff", borderRadius: "50%", width: 16, height: 16, fontSize: 10, fontWeight: 700, display: "inline-flex", alignItems: "center", justifyContent: "center" },

  sortBtn:  { display: "flex", alignItems: "center", gap: 6, padding: "9px 14px", background: "#fff", border: "1.5px solid #d1d5db", borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: "pointer", color: "#374151", whiteSpace: "nowrap", fontFamily: "inherit" },
  sortMenu: { position: "absolute", top: "calc(100% + 6px)", right: 0, background: "#fff", borderRadius: 10, border: "1.5px solid #e5e7eb", boxShadow: "0 8px 24px rgba(0,0,0,.1)", zIndex: 50, minWidth: 200, overflow: "hidden" },
  sortOption: { display: "block", width: "100%", padding: "11px 16px", background: "none", border: "none", textAlign: "left", fontSize: 14, cursor: "pointer", fontFamily: "inherit" },

  filterChip:  { display: "inline-flex", alignItems: "center", gap: 6, padding: "4px 12px", background: "#EFF6FF", border: "1px solid #bfdbfe", borderRadius: 20, fontSize: 12, fontWeight: 600, color: "#1565C0" },
  chipX:       { background: "none", border: "none", cursor: "pointer", fontSize: 14, lineHeight: 1, color: "#1565C0", padding: 0, display: "flex" },
  clearAllBtn: { padding: "4px 12px", background: "#fff", border: "1px solid #d1d5db", borderRadius: 20, fontSize: 12, fontWeight: 600, color: "#6b7280", cursor: "pointer", fontFamily: "inherit" },

  grid: { display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 18 },

  card:    { background: "#fff", borderRadius: 14, overflow: "hidden", border: "1.5px solid #e5e7eb", position: "relative" },
  imgBox:  { position: "relative", paddingBottom: "115%", background: "#f3f4f6", overflow: "hidden" },
  img:     { position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", transition: "transform .4s" },
  badgeRow:{ position: "absolute", top: 10, left: 10, display: "flex", flexDirection: "column", gap: 4, zIndex: 2 },
  badge:   { background: "#1565C0", color: "#fff", fontSize: 10, fontWeight: 700, padding: "3px 8px", borderRadius: 20, display: "inline-block" },
  wishBtn: { position: "absolute", top: 10, right: 10, width: 30, height: 30, borderRadius: "50%", border: "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 2, backdropFilter: "blur(4px)", transition: "all .2s" },
  quickAdd:{ position: "absolute", bottom: 0, left: 0, right: 0, background: "rgba(26,42,74,.9)", color: "#fff", border: "none", padding: "11px 0", cursor: "pointer", fontSize: 12, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", opacity: 0, transition: "opacity .25s", fontFamily: "inherit" },

  info:        { padding: "12px 14px 16px" },
  catLabel:    { margin: "0 0 3px", fontSize: 10, color: "#9ca3af", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.6px" },
  productName: { display: "block", margin: "0 0 8px", fontWeight: 700, fontSize: 14, color: "#1A2A4A", lineHeight: 1.35, textDecoration: "none" },
  priceRow:    { display: "flex", alignItems: "baseline", gap: 6, marginBottom: 8, flexWrap: "wrap" },
  price:       { fontWeight: 800, fontSize: 16, color: "#1565C0" },
  oldPrice:    { fontSize: 12, color: "#9ca3af", textDecoration: "line-through" },
  pctSave:     { fontSize: 11, color: "#059669", fontWeight: 700 },
  sizeChips:   { display: "flex", flexWrap: "wrap", gap: 4 },
  sizeChip:    { fontSize: 10, padding: "2px 7px", border: "1px solid #e5e7eb", borderRadius: 4, color: "#6b7280", fontWeight: 600 },

  pagination:   { display: "flex", justifyContent: "center", alignItems: "center", gap: 6, marginTop: 36, paddingTop: 24, borderTop: "1px solid #e5e7eb" },
  pageBtn:      { width: 38, height: 38, borderRadius: 8, border: "1.5px solid #e5e7eb", background: "#fff", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, fontWeight: 600, color: "#374151", transition: "all .15s", fontFamily: "inherit" },
  pageActive:   { background: "#1565C0", color: "#fff", borderColor: "#1565C0" },
  pageEllipsis: { width: 38, height: 38, display: "flex", alignItems: "center", justifyContent: "center", color: "#9ca3af", fontSize: 16 },

  empty:     { display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "80px 0", textAlign: "center" },
  emptyReset:{ marginTop: 16, padding: "10px 24px", background: "#1565C0", color: "#fff", border: "none", borderRadius: 8, fontWeight: 700, cursor: "pointer", fontSize: 14, fontFamily: "inherit" },

  overlay:   { position: "fixed", inset: 0, background: "rgba(0,0,0,.4)", zIndex: 200 },
  drawer:    { position: "fixed", left: 0, top: 0, bottom: 0, width: 320, background: "#fff", zIndex: 201, display: "flex", flexDirection: "column", boxShadow: "4px 0 24px rgba(0,0,0,.12)" },
  drawerHead:{ padding: "18px 20px", borderBottom: "1px solid #e5e7eb", display: "flex", justifyContent: "space-between", alignItems: "center" },
  applyBtn:  { display: "block", width: "100%", padding: "14px", background: "#1565C0", color: "#fff", border: "none", borderRadius: 8, fontWeight: 700, fontSize: 15, cursor: "pointer", fontFamily: "inherit" },
};
