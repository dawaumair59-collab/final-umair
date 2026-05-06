import { useState } from "react";
import { Helmet } from "react-helmet-async";
import { useRoute, Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import {
  Heart, ShoppingCart, ChevronLeft, ChevronRight,
  Star, ZoomIn, X, Ruler, Check, Share2, Truck,
  RotateCcw, ShieldCheck,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";
import { toast } from "@/hooks/use-toast";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

const API_BASE = import.meta.env.VITE_API_URL ?? "/api";

// ─── Types ───────────────────────────────────────────────────────────────────

interface Review {
  _id: string;
  userName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

interface Product {
  _id: string;
  name: string;
  slug?: string;
  description?: string;
  price: number;
  discountPrice?: number;
  images: string[];
  category: string;
  sizes?: string[];
  rating?: number;
  reviewCount?: number;
  badge?: string;
  specifications?: Record<string, string>;
  reviews?: Review[];
  stock?: number;
}

// ─── Size Guide data ─────────────────────────────────────────────────────────

const SIZE_CHART = [
  { size: "S",    chest: "34–36\"", waist: "28–30\"", hip: "35–37\"", height: "5'3\"–5'6\"" },
  { size: "M",    chest: "38–40\"", waist: "32–34\"", hip: "38–40\"", height: "5'6\"–5'9\"" },
  { size: "L",    chest: "42–44\"", waist: "36–38\"", hip: "42–44\"", height: "5'9\"–6'0\"" },
  { size: "XL",   chest: "46–48\"", waist: "40–42\"", hip: "46–48\"", height: "6'0\"–6'2\"" },
  { size: "XXL",  chest: "50–52\"", waist: "44–46\"", hip: "50–52\"", height: "6'2\"–6'4\"" },
  { size: "XXXL", chest: "54–56\"", waist: "48–50\"", hip: "54–56\"", height: "6'4\"+",      },
];

// ─── Sub-components ───────────────────────────────────────────────────────────

function StarRating({ rating, count }: { rating: number; count?: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
      <div style={{ display: "flex", gap: 2 }}>
        {[1, 2, 3, 4, 5].map((n) => (
          <Star
            key={n}
            size={16}
            fill={n <= Math.round(rating) ? "#F59E0B" : "none"}
            stroke={n <= Math.round(rating) ? "#F59E0B" : "#d1d5db"}
          />
        ))}
      </div>
      <span style={{ fontSize: 14, color: "#6b7280" }}>
        {rating?.toFixed(1)} {count != null && `(${count} reviews)`}
      </span>
    </div>
  );
}

function SizeGuideModal({ onClose }: { onClose: () => void }) {
  return (
    <>
      <div style={s.modalOverlay} onClick={onClose} />
      <div style={s.modal}>
        <div style={s.modalHeader}>
          <h3 style={s.modalTitle}>Size Guide</h3>
          <button onClick={onClose} style={s.modalClose}><X size={20} /></button>
        </div>
        <p style={{ fontSize: 13, color: "#6b7280", margin: "0 0 16px" }}>
          All measurements are in inches. For the best fit, measure yourself and refer to the chart below.
        </p>
        <div style={{ overflowX: "auto" }}>
          <table style={s.sizeTable}>
            <thead>
              <tr>
                {["Size", "Chest", "Waist", "Hip", "Height"].map((h) => (
                  <th key={h} style={s.sizeTableTh}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {SIZE_CHART.map((row, i) => (
                <tr key={row.size} style={{ background: i % 2 === 0 ? "#fff" : "#f8fafc" }}>
                  <td style={{ ...s.sizeTableTd, fontWeight: 700, color: "#1A2A4A" }}>{row.size}</td>
                  <td style={s.sizeTableTd}>{row.chest}</td>
                  <td style={s.sizeTableTd}>{row.waist}</td>
                  <td style={s.sizeTableTd}>{row.hip}</td>
                  <td style={s.sizeTableTd}>{row.height}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p style={{ fontSize: 12, color: "#9ca3af", marginTop: 14 }}>
          💡 Tip: When between sizes, we recommend sizing up for rainwear to ensure comfortable layering.
        </p>
      </div>
    </>
  );
}

function ReviewCard({ review }: { review: Review }) {
  return (
    <div style={s.reviewCard}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={s.reviewAvatar}>{review.userName?.slice(0, 2).toUpperCase()}</div>
          <div>
            <p style={{ margin: 0, fontWeight: 700, fontSize: 14, color: "#1A2A4A" }}>{review.userName}</p>
            <StarRating rating={review.rating} />
          </div>
        </div>
        <span style={{ fontSize: 12, color: "#9ca3af" }}>
          {new Date(review.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
        </span>
      </div>
      <p style={{ margin: 0, fontSize: 14, color: "#4b5563", lineHeight: 1.65 }}>{review.comment}</p>
    </div>
  );
}

function RelatedCard({ product }: { product: Product }) {
  const { addItem, openCart } = useCart();
  const img = product.images?.[0] ?? `https://placehold.co/300x360/A8D8EA/1A2A4A?text=${encodeURIComponent(product.name)}`;
  const discounted = product.discountPrice && product.discountPrice < product.price;
  return (
    <Link href={`/products/${product._id}`} style={{ textDecoration: "none" }}>
      <div style={s.relCard} className="prw-card">
        <div style={s.relImgBox}>
          <img src={img} alt={product.name} style={s.relImg} loading="lazy" />
          {discounted && (
            <span style={s.relBadge}>
              {Math.round((1 - product.discountPrice! / product.price) * 100)}% OFF
            </span>
          )}
          <button
            onClick={(e) => {
              e.preventDefault();
              addItem({ productId: product._id, name: product.name, price: product.discountPrice ?? product.price, image: img, size: "M", quantity: 1 });
              openCart();
            }}
            className="prw-quick-add"
            style={s.relQuickAdd}
          >
            <ShoppingCart size={13} style={{ marginRight: 4 }} /> Quick Add
          </button>
        </div>
        <div style={{ padding: "10px 12px 14px" }}>
          <p style={{ margin: "0 0 2px", fontSize: 10, color: "#9ca3af", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.6px" }}>{product.category}</p>
          <p style={{ margin: "0 0 6px", fontWeight: 700, fontSize: 14, color: "#1A2A4A", lineHeight: 1.3 }}>{product.name}</p>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 16, fontWeight: 800, color: "#1565C0" }}>
              ₹{(product.discountPrice ?? product.price).toLocaleString("en-IN")}
            </span>
            {discounted && <span style={{ fontSize: 12, color: "#9ca3af", textDecoration: "line-through" }}>₹{product.price.toLocaleString("en-IN")}</span>}
          </div>
        </div>
      </div>
    </Link>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function ProductDetail() {
  const [, params] = useRoute("/products/:slug");
  const slug = params?.slug ?? "";

  // UI state
  const [mainImgIdx,  setMainImgIdx]  = useState(0);
  const [selectedSize, setSelectedSize] = useState("");
  const [qty,         setQty]         = useState(1);
  const [activeTab,   setActiveTab]   = useState<"description" | "specs" | "reviews">("description");
  const [sizeGuide,   setSizeGuide]   = useState(false);
  const [zoomed,      setZoomed]      = useState(false);
  const [addedAnim,   setAddedAnim]   = useState(false);

  const { addItem, openCart } = useCart();
  const { toggle, has }       = useWishlist();

  const { data: productData, isLoading, isError } = useQuery<{ success: boolean; product: Product }>({
    queryKey: ["product", slug],
    queryFn: () => fetch(`${API_BASE}/products/${slug}`).then((r) => r.json()),
    enabled: !!slug,
  });

  const product  = productData?.product;

  const { data: relatedData } = useQuery<{ products: Product[] }>({
    queryKey: ["related", product?.category],
    queryFn: () =>
      fetch(`${API_BASE}/products?category=${product!.category}&limit=5`).then((r) => r.json()),
    enabled: !!product?.category,
    select: (d) => ({ products: d.products.filter((p) => p._id !== product?._id).slice(0, 4) }),
  });

  const related = relatedData?.products ?? [];

  // ── Derived ──
  const images     = product?.images?.length ? product.images : ["https://placehold.co/600x700/A8D8EA/1A2A4A?text=Prince+Rainwear"];
  const discounted = product && product.discountPrice && product.discountPrice < product.price;
  const pct        = discounted ? Math.round((1 - product!.discountPrice! / product!.price) * 100) : 0;
  const isWished   = product ? has(product._id) : false;
  const mainImg    = images[Math.min(mainImgIdx, images.length - 1)];

  function handleAddToCart() {
    if (!product) return;
    if (!selectedSize && product.sizes?.length) {
      toast({ title: "Please select a size", description: "Choose your size before adding to cart.", variant: "destructive" });
      return;
    }
    addItem({
      productId: product._id,
      name:      product.name,
      price:     product.discountPrice ?? product.price,
      image:     images[0],
      size:      selectedSize || "One Size",
      quantity:  qty,
    });
    setAddedAnim(true);
    setTimeout(() => setAddedAnim(false), 1800);
    toast({ title: "Added to cart! 🛒", description: `${product.name} × ${qty} added successfully.` });
    openCart();
  }

  function handleWishlist() {
    if (!product) return;
    toggle({ productId: product._id, name: product.name, price: product.price, image: images[0] });
    toast({
      title: has(product._id) ? "Removed from wishlist" : "Added to wishlist ❤️",
      description: has(product._id) ? "" : "You can find it in your wishlist anytime.",
    });
  }

  // ── Loading / Error states ──
  if (isLoading) return (
    <div style={{ fontFamily: "'DM Sans', sans-serif", minHeight: "100vh", background: "#f8fafc" }}>
      <Navbar />
      <LoadingSkeleton />
    </div>
  );
  if (isError || !product) return (
    <div style={{ fontFamily: "'DM Sans', sans-serif", minHeight: "100vh", background: "#f8fafc" }}>
      <Navbar />
      <div style={s.errorState}>
        <span style={{ fontSize: 48 }}>☂</span>
        <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: 24, margin: "12px 0 8px" }}>Product Not Found</h2>
        <p style={{ color: "#6b7280", marginBottom: 24 }}>This product doesn't exist or may have been removed.</p>
        <Link href="/products" style={s.errorBtn}>Browse All Products</Link>
      </div>
      <Footer />
    </div>
  );

  // ── SEO values ──
  const SITE_URL    = "https://www.princerainwear.in";
  const seoTitle    = `${product.name} — Prince Rainwear`;
  const seoDesc     = product.description
    ? product.description.slice(0, 150).trimEnd() + (product.description.length > 150 ? "…" : "")
    : `Buy ${product.name} online. Waterproof, durable and stylish. Free delivery above ₹999.`;
  const seoImg      = product.images?.[0] ?? `${SITE_URL}/opengraph.jpg`;
  const seoUrl      = `${SITE_URL}/products/${product.slug ?? product._id}`;

  // ── Main render ──
  return (
    <div style={s.page}>
      <Helmet>
        <title>{seoTitle}</title>
        <meta name="description" content={seoDesc} />
        <link rel="canonical" href={seoUrl} />
        {/* Open Graph */}
        <meta property="og:type"        content="product" />
        <meta property="og:url"         content={seoUrl} />
        <meta property="og:title"       content={seoTitle} />
        <meta property="og:description" content={seoDesc} />
        <meta property="og:image"       content={seoImg} />
        <meta property="og:image:alt"   content={product.name} />
        <meta property="og:site_name"   content="Prince Rainwear" />
        <meta property="product:price:amount"   content={String(product.discountPrice ?? product.price)} />
        <meta property="product:price:currency" content="INR" />
        {/* Twitter Card */}
        <meta name="twitter:card"        content="summary_large_image" />
        <meta name="twitter:title"       content={seoTitle} />
        <meta name="twitter:description" content={seoDesc} />
        <meta name="twitter:image"       content={seoImg} />
        <meta name="twitter:image:alt"   content={product.name} />
      </Helmet>

      <Navbar />

      {/* Breadcrumb */}
      <div style={s.breadWrap}>
        <div style={s.breadInner}>
          <Link href="/" style={s.breadLink}>Home</Link>
          <span style={s.breadSep}>›</span>
          <Link href={`/products?category=${product.category}`} style={s.breadLink}>{product.category}</Link>
          <span style={s.breadSep}>›</span>
          <span style={s.breadCurrent}>{product.name}</span>
        </div>
      </div>

      <div style={s.container}>
        {/* ══════════════════════════════════════════════════════
            TOP SECTION — Gallery + Info
        ══════════════════════════════════════════════════════ */}
        <div style={s.topGrid} className="prw-detail-grid">

          {/* ── Left: Image Gallery ── */}
          <div style={s.galleryCol} className="prw-detail-gallery">
            {/* Thumbnails */}
            <div style={s.thumbCol}>
              {images.map((img, i) => (
                <button
                  key={i}
                  onClick={() => setMainImgIdx(i)}
                  style={{ ...s.thumb, borderColor: i === mainImgIdx ? "#1565C0" : "#e5e7eb" }}
                >
                  <img src={img} alt={`View ${i + 1}`} style={s.thumbImg} />
                </button>
              ))}
            </div>

            {/* Main image */}
            <div style={s.mainImgWrap}>
              {product.badge && <span style={s.imgBadge}>{product.badge}</span>}
              {pct > 0 && <span style={{ ...s.imgBadge, top: product.badge ? 46 : 12, background: "#059669" }}>{pct}% OFF</span>}

              <img
                src={mainImg}
                alt={product.name}
                style={s.mainImg}
                onClick={() => setZoomed(true)}
              />

              <button onClick={() => setZoomed(true)} style={s.zoomBtn} aria-label="Zoom image">
                <ZoomIn size={18} />
              </button>

              {/* Arrow nav */}
              {images.length > 1 && (
                <>
                  <button
                    onClick={() => setMainImgIdx((i) => (i - 1 + images.length) % images.length)}
                    style={{ ...s.arrowBtn, left: 8 }}
                  ><ChevronLeft size={18} /></button>
                  <button
                    onClick={() => setMainImgIdx((i) => (i + 1) % images.length)}
                    style={{ ...s.arrowBtn, right: 8 }}
                  ><ChevronRight size={18} /></button>
                </>
              )}
            </div>
          </div>

          {/* ── Right: Product Info ── */}
          <div style={s.infoCol} className="prw-detail-info">
            {/* Category + share */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
              <Link href={`/products?category=${product.category}`} style={s.catChip}>{product.category}</Link>
              <button
                onClick={() => { navigator.clipboard.writeText(window.location.href); toast({ title: "Link copied!" }); }}
                style={s.shareBtn}
              >
                <Share2 size={15} /> Share
              </button>
            </div>

            <h1 style={s.productName}>{product.name}</h1>

            {product.rating != null && (
              <div style={{ marginBottom: 14 }}>
                <StarRating rating={product.rating} count={product.reviewCount} />
              </div>
            )}

            {/* Price */}
            <div style={s.priceBlock}>
              <span style={s.price}>₹{(product.discountPrice ?? product.price).toLocaleString("en-IN")}</span>
              {discounted && (
                <>
                  <span style={s.oldPrice}>₹{product.price.toLocaleString("en-IN")}</span>
                  <span style={s.saveBadge}>You save ₹{(product.price - product.discountPrice!).toLocaleString("en-IN")}</span>
                </>
              )}
            </div>
            <p style={s.taxNote}>Inclusive of all taxes · Free shipping on orders above ₹999</p>

            <div style={s.divider} />

            {/* Size selector */}
            {product.sizes && product.sizes.length > 0 && (
              <div style={{ marginBottom: 20 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                  <p style={s.label}>
                    Select Size
                    {selectedSize && <span style={{ fontWeight: 400, color: "#1565C0", marginLeft: 6 }}>— {selectedSize}</span>}
                  </p>
                  <button onClick={() => setSizeGuide(true)} style={s.sizeGuideBtn}>
                    <Ruler size={14} /> Size Guide
                  </button>
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                  {product.sizes.map((sz) => (
                    <button
                      key={sz}
                      onClick={() => setSelectedSize(sz)}
                      style={{
                        ...s.sizeBtn,
                        background:   selectedSize === sz ? "#1A2A4A" : "#fff",
                        color:        selectedSize === sz ? "#fff"    : "#374151",
                        borderColor:  selectedSize === sz ? "#1A2A4A" : "#d1d5db",
                        transform:    selectedSize === sz ? "scale(1.06)" : "scale(1)",
                      }}
                    >
                      {selectedSize === sz && <Check size={12} style={{ marginRight: 4 }} />}
                      {sz}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quantity */}
            <div style={{ marginBottom: 20 }}>
              <p style={s.label}>Quantity</p>
              <div style={s.qtyWrap}>
                <button onClick={() => setQty((q) => Math.max(1, q - 1))} style={s.qtyBtn}>−</button>
                <span style={s.qtyNum}>{qty}</span>
                <button onClick={() => setQty((q) => Math.min(10, q + 1))} style={s.qtyBtn}>+</button>
                {product.stock != null && product.stock < 10 && (
                  <span style={s.stockWarn}>Only {product.stock} left!</span>
                )}
              </div>
            </div>

            {/* CTA buttons */}
            <div style={s.ctaRow} className="prw-detail-cta-row">
              <button
                onClick={handleAddToCart}
                style={{ ...s.addCartBtn, background: addedAnim ? "#059669" : "#1565C0" }}
              >
                {addedAnim
                  ? <><Check size={18} style={{ marginRight: 8 }} /> Added!</>
                  : <><ShoppingCart size={18} style={{ marginRight: 8 }} /> Add to Cart</>}
              </button>
              <button
                onClick={handleWishlist}
                style={{ ...s.wishBtn, color: isWished ? "#ef4444" : "#1A2A4A", borderColor: isWished ? "#fecaca" : "#d1d5db" }}
              >
                <Heart size={20} fill={isWished ? "#ef4444" : "none"} />
              </button>
            </div>

            {/* Trust strip */}
            <div style={s.trustStrip}>
              <div style={s.trustItem}><Truck size={16} style={{ color: "#1565C0" }} /><span>Free delivery above ₹999</span></div>
              <div style={s.trustItem}><RotateCcw size={16} style={{ color: "#059669" }} /><span>7-day easy returns</span></div>
              <div style={s.trustItem}><ShieldCheck size={16} style={{ color: "#7c3aed" }} /><span>100% genuine product</span></div>
            </div>
          </div>
        </div>

        {/* ══════════════════════════════════════════════════════
            TABS — Description / Specifications / Reviews
        ══════════════════════════════════════════════════════ */}
        <div style={s.tabsSection}>
          <div style={s.tabBar}>
            {(["description", "specs", "reviews"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                style={{ ...s.tabBtn, ...(activeTab === tab ? s.tabActive : {}) }}
              >
                {tab === "description" ? "Description" : tab === "specs" ? "Specifications" : `Reviews (${product.reviewCount ?? 0})`}
              </button>
            ))}
          </div>

          <div style={s.tabContent}>
            {/* Description */}
            {activeTab === "description" && (
              <div>
                {product.description ? (
                  <p style={s.descText}>{product.description}</p>
                ) : (
                  <div style={s.descPlaceholder}>
                    <p style={s.descText}>Experience the perfect blend of style and functionality with {product.name}. Engineered for India's tough monsoon season, this rainwear keeps you completely dry while ensuring you look great.</p>
                    <ul style={s.featureList}>
                      {["100% waterproof — tested for 24h rainfall resistance", "Lightweight & breathable — no sweating inside", "Reinforced seams — triple-stitched for durability", "Quick-dry fabric — ready for the next rain in minutes", "Compact fold — fits easily into your bag"].map((f) => (
                        <li key={f} style={s.featureItem}>
                          <Check size={15} style={{ color: "#059669", flexShrink: 0 }} />
                          {f}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {/* Specs */}
            {activeTab === "specs" && (
              <div style={{ overflowX: "auto" }}>
                <table style={s.specTable}>
                  <tbody>
                    {(product.specifications
                      ? Object.entries(product.specifications)
                      : [
                          ["Material",      "100% Polyester (PVC coated)"],
                          ["Waterproofing", "IPX6 Rated"],
                          ["Weight",        "~450g"],
                          ["Hood",          "Adjustable with drawstring"],
                          ["Pockets",       "2 front zip pockets"],
                          ["Care",          "Machine wash cold, do not tumble dry"],
                          ["Country",       "Made in India"],
                        ]
                    ).map(([k, v], i) => (
                      <tr key={k} style={{ background: i % 2 === 0 ? "#f8fafc" : "#fff" }}>
                        <td style={s.specKey}>{k}</td>
                        <td style={s.specVal}>{v}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Reviews */}
            {activeTab === "reviews" && (
              <div>
                {/* Rating summary */}
                {product.rating != null && (
                  <div style={s.ratingBig}>
                    <div style={s.ratingScore}>
                      <span style={s.ratingNum}>{product.rating.toFixed(1)}</span>
                      <StarRating rating={product.rating} count={product.reviewCount} />
                    </div>
                    <div style={s.ratingBars}>
                      {[5, 4, 3, 2, 1].map((n) => (
                        <div key={n} style={s.ratingBarRow}>
                          <span style={{ fontSize: 12, width: 8 }}>{n}</span>
                          <Star size={12} fill="#F59E0B" stroke="#F59E0B" />
                          <div style={s.ratingBarTrack}>
                            <div style={{ ...s.ratingBarFill, width: `${(n / 5) * 70}%` }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {product.reviews && product.reviews.length > 0 ? (
                  <div style={{ display: "flex", flexDirection: "column", gap: 16, marginTop: 20 }}>
                    {product.reviews.map((r) => <ReviewCard key={r._id} review={r} />)}
                  </div>
                ) : (
                  <div style={s.noReviews}>
                    <Star size={32} color="#d1d5db" />
                    <p style={{ margin: "12px 0 4px", fontWeight: 600, color: "#374151" }}>No reviews yet</p>
                    <p style={{ color: "#9ca3af", fontSize: 14 }}>Be the first to review this product!</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* ══════════════════════════════════════════════════════
            RELATED PRODUCTS
        ══════════════════════════════════════════════════════ */}
        {related.length > 0 && (
          <div style={s.relatedSection}>
            <h2 style={s.relatedTitle}>You May Also Like</h2>
            <div style={s.relatedGrid}>
              {related.map((p) => <RelatedCard key={p._id} product={p} />)}
            </div>
          </div>
        )}
      </div>

      {/* ── Mobile sticky CTA (shown only on ≤767px via CSS) ── */}
      <div className="prw-mobile-sticky-cta" style={{ position: "fixed", bottom: 64, left: 0, right: 0, zIndex: 90, background: "#fff", borderTop: "1px solid #e5e7eb", padding: "10px 16px", gap: 10, alignItems: "center", boxShadow: "0 -2px 16px rgba(0,0,0,.1)" }}>
        <button
          onClick={handleAddToCart}
          style={{ flex: 1, height: 46, background: addedAnim ? "#059669" : "#1565C0", color: "#fff", border: "none", borderRadius: 8, fontWeight: 700, fontSize: 15, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, fontFamily: "'DM Sans', sans-serif", cursor: "pointer" }}
        >
          <ShoppingCart size={18} />
          {addedAnim ? "Added!" : "Add to Cart"}
        </button>
        <button
          onClick={handleWishlist}
          style={{ width: 46, height: 46, background: isWished ? "#FFF1F2" : "#f8fafc", border: `1.5px solid ${isWished ? "#fecaca" : "#e5e7eb"}`, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", flexShrink: 0 }}
          aria-label="Wishlist"
        >
          <Heart size={20} fill={isWished ? "#ef4444" : "none"} color={isWished ? "#ef4444" : "#374151"} />
        </button>
      </div>

      {/* ── Zoomed image modal ── */}
      {zoomed && (
        <>
          <div style={s.modalOverlay} onClick={() => setZoomed(false)} />
          <div style={s.zoomModal}>
            <button onClick={() => setZoomed(false)} style={s.zoomClose}><X size={22} /></button>
            <img src={mainImg} alt={product.name} style={s.zoomImg} />
            {images.length > 1 && (
              <div style={s.zoomThumbRow}>
                {images.map((img, i) => (
                  <button key={i} onClick={() => setMainImgIdx(i)} style={{ ...s.zoomThumb, borderColor: i === mainImgIdx ? "#1565C0" : "transparent" }}>
                    <img src={img} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  </button>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {/* ── Size guide modal ── */}
      {sizeGuide && <SizeGuideModal onClose={() => setSizeGuide(false)} />}

      {/* Global card hover styles */}
      <style>{`
        .prw-card { transition: box-shadow .25s, transform .25s; }
        .prw-card:hover { box-shadow: 0 8px 24px rgba(26,42,74,.12); transform: translateY(-2px); }
        .prw-card:hover .prw-quick-add { opacity: 1 !important; }
      `}</style>

      <Footer />
    </div>
  );
}

// ─── Loading Skeleton ─────────────────────────────────────────────────────────

function LoadingSkeleton() {
  return (
    <div style={{ fontFamily: "'DM Sans', sans-serif", maxWidth: 1260, margin: "0 auto", padding: "28px 24px" }}>
      <style>{`@keyframes prw-pulse{0%,100%{opacity:1}50%{opacity:.45}}`}</style>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 40 }}>
        <div>
          <div style={{ paddingBottom: "110%", background: "#e5e7eb", borderRadius: 16, animation: "prw-pulse 1.4s ease-in-out infinite" }} />
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 16, paddingTop: 12 }}>
          {[120, 200, 60, 80, 100, 140].map((w, i) => (
            <div key={i} style={{ height: i === 1 ? 40 : 18, width: `${w}px`, maxWidth: "100%", background: "#e5e7eb", borderRadius: 6, animation: "prw-pulse 1.4s ease-in-out infinite" }} />
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────

const s: Record<string, React.CSSProperties> = {
  page:      { fontFamily: "'DM Sans', sans-serif", color: "#1A2A4A", minHeight: "100vh", background: "#f8fafc" },
  container: { maxWidth: 1260, margin: "0 auto", padding: "28px 24px 60px" },

  breadWrap:  { background: "#fff", borderBottom: "1px solid #e5e7eb" },
  breadInner: { maxWidth: 1260, margin: "0 auto", padding: "12px 24px", display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "#6b7280", flexWrap: "wrap" },
  breadLink:  { color: "#1565C0", textDecoration: "none", fontWeight: 600 },
  breadSep:   { color: "#d1d5db" },
  breadCurrent: { color: "#374151", fontWeight: 500 },

  // Top grid
  topGrid:    { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 48, marginBottom: 48, background: "#fff", borderRadius: 18, padding: "32px", border: "1.5px solid #e5e7eb" },
  galleryCol: { display: "flex", gap: 14, minWidth: 0 },
  thumbCol:   { display: "flex", flexDirection: "column", gap: 10, width: 76, flexShrink: 0 },
  thumb:      { width: 76, height: 76, borderRadius: 10, border: "2px solid", cursor: "pointer", overflow: "hidden", padding: 0, background: "#f3f4f6", flexShrink: 0, transition: "border-color .2s" },
  thumbImg:   { width: "100%", height: "100%", objectFit: "cover" },
  mainImgWrap:{ flex: 1, position: "relative", borderRadius: 14, overflow: "hidden", background: "#f3f4f6", cursor: "zoom-in", minHeight: 420 },
  mainImg:    { width: "100%", height: "100%", objectFit: "cover", position: "absolute", inset: 0 },
  imgBadge:   { position: "absolute", top: 12, left: 12, zIndex: 2, background: "#1565C0", color: "#fff", fontSize: 11, fontWeight: 700, padding: "4px 10px", borderRadius: 20 },
  zoomBtn:    { position: "absolute", bottom: 12, right: 12, background: "rgba(255,255,255,.9)", border: "none", borderRadius: 8, width: 36, height: 36, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "#374151", zIndex: 2 },
  arrowBtn:   { position: "absolute", top: "50%", transform: "translateY(-50%)", background: "rgba(255,255,255,.9)", border: "none", borderRadius: "50%", width: 36, height: 36, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", zIndex: 2, color: "#1A2A4A" },

  // Info column
  infoCol:    { display: "flex", flexDirection: "column", minWidth: 0 },
  catChip:    { display: "inline-block", background: "#EFF6FF", color: "#1565C0", padding: "4px 12px", borderRadius: 20, fontSize: 12, fontWeight: 700, letterSpacing: "0.5px", textDecoration: "none" },
  shareBtn:   { display: "flex", alignItems: "center", gap: 6, background: "none", border: "1.5px solid #e5e7eb", borderRadius: 8, padding: "6px 12px", fontSize: 13, color: "#6b7280", cursor: "pointer", fontWeight: 500 },
  productName:{ fontFamily: "'Playfair Display', serif", fontSize: 28, fontWeight: 700, margin: "10px 0 12px", lineHeight: 1.25, color: "#1A2A4A" },

  priceBlock: { display: "flex", alignItems: "baseline", gap: 12, flexWrap: "wrap", marginBottom: 4 },
  price:      { fontSize: 30, fontWeight: 800, color: "#1565C0" },
  oldPrice:   { fontSize: 18, color: "#9ca3af", textDecoration: "line-through" },
  saveBadge:  { background: "#ECFDF5", color: "#059669", fontSize: 13, fontWeight: 700, padding: "3px 10px", borderRadius: 20 },
  taxNote:    { fontSize: 12, color: "#9ca3af", margin: "0 0 16px" },
  divider:    { height: 1, background: "#f3f4f6", margin: "4px 0 20px" },

  label:      { margin: "0 0 0", fontWeight: 700, fontSize: 14, color: "#374151" },
  sizeGuideBtn: { display: "flex", alignItems: "center", gap: 5, background: "none", border: "none", color: "#1565C0", fontSize: 13, fontWeight: 600, cursor: "pointer", padding: 0 },
  sizeBtn:    { display: "flex", alignItems: "center", padding: "8px 16px", border: "2px solid", borderRadius: 8, fontWeight: 700, fontSize: 14, cursor: "pointer", transition: "all .15s" },

  qtyWrap:    { display: "flex", alignItems: "center", gap: 0, width: "fit-content", border: "1.5px solid #d1d5db", borderRadius: 10, overflow: "hidden" },
  qtyBtn:     { width: 40, height: 42, background: "#f8fafc", border: "none", cursor: "pointer", fontSize: 20, fontWeight: 300, color: "#374151", display: "flex", alignItems: "center", justifyContent: "center" },
  qtyNum:     { width: 48, textAlign: "center", fontWeight: 700, fontSize: 16, color: "#1A2A4A" },
  stockWarn:  { marginLeft: 12, fontSize: 12, fontWeight: 700, color: "#ef4444", background: "#fef2f2", padding: "4px 10px", borderRadius: 20 },

  ctaRow:     { display: "flex", gap: 12, marginBottom: 20 },
  addCartBtn: { flex: 1, padding: "15px 24px", color: "#fff", border: "none", borderRadius: 12, fontWeight: 700, fontSize: 16, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", transition: "background .4s", letterSpacing: "0.3px" },
  wishBtn:    { width: 52, height: 52, border: "2px solid", borderRadius: 12, background: "#fff", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, transition: "all .2s" },

  trustStrip: { display: "flex", flexDirection: "column", gap: 10, background: "#f8fafc", borderRadius: 10, padding: "14px 16px", border: "1px solid #e5e7eb" },
  trustItem:  { display: "flex", alignItems: "center", gap: 10, fontSize: 13, color: "#374151" },

  // Tabs
  tabsSection: { background: "#fff", borderRadius: 16, border: "1.5px solid #e5e7eb", marginBottom: 36, overflow: "hidden" },
  tabBar:      { display: "flex", borderBottom: "1.5px solid #e5e7eb" },
  tabBtn:      { padding: "16px 28px", background: "none", border: "none", fontSize: 15, fontWeight: 600, cursor: "pointer", color: "#6b7280", borderBottom: "3px solid transparent", marginBottom: "-1.5px", transition: "all .2s" },
  tabActive:   { color: "#1565C0", borderBottomColor: "#1565C0" },
  tabContent:  { padding: "28px 32px" },

  descText:        { fontSize: 15, color: "#4b5563", lineHeight: 1.8, margin: 0 },
  descPlaceholder: { display: "flex", flexDirection: "column", gap: 16 },
  featureList:     { margin: 0, padding: 0, listStyle: "none", display: "flex", flexDirection: "column", gap: 10 },
  featureItem:     { display: "flex", alignItems: "flex-start", gap: 10, fontSize: 14, color: "#374151" },

  specTable:   { width: "100%", borderCollapse: "collapse", borderRadius: 8, overflow: "hidden" },
  specKey:     { padding: "12px 16px", fontSize: 14, fontWeight: 700, color: "#374151", width: "35%", verticalAlign: "top" },
  specVal:     { padding: "12px 16px", fontSize: 14, color: "#4b5563" },

  ratingBig:    { display: "flex", gap: 32, alignItems: "flex-start", padding: "20px", background: "#f8fafc", borderRadius: 12, marginBottom: 4 },
  ratingScore:  { display: "flex", flexDirection: "column", gap: 8, alignItems: "center" },
  ratingNum:    { fontSize: 48, fontWeight: 800, color: "#1A2A4A", lineHeight: 1 },
  ratingBars:   { flex: 1, display: "flex", flexDirection: "column", gap: 6 },
  ratingBarRow: { display: "flex", alignItems: "center", gap: 8 },
  ratingBarTrack: { flex: 1, height: 8, background: "#e5e7eb", borderRadius: 4, overflow: "hidden" },
  ratingBarFill:  { height: "100%", background: "#F59E0B", borderRadius: 4, transition: "width .5s" },

  reviewCard:   { padding: "18px 20px", border: "1.5px solid #e5e7eb", borderRadius: 12, background: "#fff" },
  reviewAvatar: { width: 38, height: 38, borderRadius: "50%", background: "linear-gradient(135deg,#1A2A4A,#1565C0)", color: "#fff", fontSize: 12, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 },
  noReviews:    { textAlign: "center", padding: "40px 0", display: "flex", flexDirection: "column", alignItems: "center" },

  // Related
  relatedSection: { marginTop: 12 },
  relatedTitle:   { fontFamily: "'Playfair Display', serif", fontSize: 24, fontWeight: 700, margin: "0 0 20px", color: "#1A2A4A" },
  relatedGrid:    { display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16 },
  relCard:        { background: "#fff", borderRadius: 14, overflow: "hidden", border: "1.5px solid #e5e7eb" },
  relImgBox:      { position: "relative", paddingBottom: "110%", background: "#f3f4f6", overflow: "hidden" },
  relImg:         { position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" },
  relBadge:       { position: "absolute", top: 8, left: 8, background: "#059669", color: "#fff", fontSize: 10, fontWeight: 700, padding: "3px 8px", borderRadius: 20, zIndex: 2 },
  relQuickAdd:    { position: "absolute", bottom: 0, left: 0, right: 0, background: "rgba(21,101,192,.9)", color: "#fff", border: "none", cursor: "pointer", fontSize: 12, fontWeight: 600, padding: "9px", display: "flex", alignItems: "center", justifyContent: "center", opacity: 0, transition: "opacity .2s", zIndex: 2 },

  // Size modal
  modalOverlay: { position: "fixed", inset: 0, background: "rgba(0,0,0,.5)", zIndex: 400, backdropFilter: "blur(3px)" },
  modal:        { position: "fixed", top: "50%", left: "50%", transform: "translate(-50%,-50%)", background: "#fff", borderRadius: 16, padding: "28px 28px 24px", zIndex: 401, width: "min(600px, 94vw)", maxHeight: "85vh", overflowY: "auto", boxShadow: "0 20px 60px rgba(0,0,0,.2)" },
  modalHeader:  { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  modalTitle:   { fontFamily: "'Playfair Display', serif", fontSize: 20, fontWeight: 700, margin: 0, color: "#1A2A4A" },
  modalClose:   { background: "none", border: "none", cursor: "pointer", color: "#6b7280", display: "flex", padding: 4 },
  sizeTable:    { width: "100%", borderCollapse: "collapse", fontSize: 14 },
  sizeTableTh:  { padding: "10px 14px", background: "#1A2A4A", color: "#fff", fontWeight: 700, textAlign: "left" },
  sizeTableTd:  { padding: "10px 14px", color: "#374151" },

  // Zoom modal
  zoomModal:    { position: "fixed", top: "50%", left: "50%", transform: "translate(-50%,-50%)", background: "#fff", borderRadius: 16, zIndex: 401, width: "min(780px, 95vw)", maxHeight: "90vh", display: "flex", flexDirection: "column", overflow: "hidden", boxShadow: "0 20px 60px rgba(0,0,0,.25)" },
  zoomClose:    { position: "absolute", top: 12, right: 12, background: "rgba(255,255,255,.95)", border: "none", borderRadius: "50%", width: 40, height: 40, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "#374151", zIndex: 1, boxShadow: "0 2px 8px rgba(0,0,0,.15)" },
  zoomImg:      { width: "100%", height: "70vh", objectFit: "contain", background: "#f8fafc" },
  zoomThumbRow: { display: "flex", gap: 8, padding: "12px 16px", borderTop: "1px solid #e5e7eb", overflowX: "auto" },
  zoomThumb:    { width: 52, height: 52, borderRadius: 8, border: "2px solid", overflow: "hidden", cursor: "pointer", flexShrink: 0, padding: 0 },

  // Error
  errorState: { display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "60vh", textAlign: "center", fontFamily: "'DM Sans', sans-serif", color: "#1A2A4A" },
  errorBtn:   { display: "inline-block", padding: "12px 28px", background: "#1565C0", color: "#fff", borderRadius: 10, fontWeight: 700, textDecoration: "none", fontSize: 15 },
};
