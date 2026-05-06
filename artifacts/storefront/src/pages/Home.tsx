import { useState, useEffect, useRef, useCallback } from "react";
import { Helmet } from "react-helmet-async";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Star, ChevronLeft, ChevronRight, ShoppingCart } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";
import { Heart } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

const API_BASE = import.meta.env.VITE_API_URL ?? "/api";

// ─── Types ────────────────────────────────────────────────────────────────────

interface Product {
  _id: string; name: string; price: number; discountPrice?: number;
  images: string[]; category: string; rating?: number; reviewCount?: number; badge?: string;
}

interface HeroSlide { bg: string; heading: string; sub: string; cta: string; href: string; dark: boolean; image?: string; }
interface Category   { label: string; icon: string; slug: string; color: string; }
interface TrustBadge { icon: string; title: string; sub: string; }
interface Testimonial { name: string; city: string; rating: number; avatar: string; text: string; visible: boolean; }

interface HomepageSettings {
  announcementBar?: { text?: string; bgColor?: string; textColor?: string; visible?: boolean };
  heroSlides?: HeroSlide[];
  categories?: Category[];
  bestSellers?: { heading?: string; sub?: string; visible?: boolean };
  offerBanner?: { pill?: string; title?: string; sub?: string; code?: string; ctaText?: string; ctaLink?: string; visible?: boolean };
  newArrivals?: { heading?: string; sub?: string; visible?: boolean };
  brandStory?: { heading?: string; para1?: string; para2?: string; since?: string; stat1val?: string; stat1label?: string; stat2val?: string; stat2label?: string; stat3val?: string; stat3label?: string; visible?: boolean };
  trustBadges?: TrustBadge[];
  testimonials?: Testimonial[];
  seo?: { title?: string; description?: string; ogImage?: string };
  footer?: { about?: string; whatsapp?: string; instagram?: string; facebook?: string; copyright?: string };
}

// ─── Static fallback data ─────────────────────────────────────────────────────

const DEFAULT_SLIDES: HeroSlide[] = [
  { bg: "#1A2A4A", heading: "Stay Dry. Stay Confident.", sub: "New Monsoon Collection 2026", cta: "Shop Now", href: "/products", dark: false },
  { bg: "#A8D8EA", heading: "Men's Rainwear", sub: "Stylish & 100% Waterproof", cta: "Shop Men", href: "/products?category=Men", dark: true },
  { bg: "#1565C0", heading: "Women's Collection", sub: "Rain Ready. Always Stylish.", cta: "Shop Women", href: "/products?category=Women", dark: false },
  { bg: "#2E7D32", heading: "Kids Rainwear", sub: "Keep Your Little Ones Dry", cta: "Shop Kids", href: "/products?category=Kids", dark: false },
  { bg: "#4A148C", heading: "Ponchos & Accessories", sub: "Lightweight. Easy to Carry.", cta: "Explore Now", href: "/products?category=Ponchos", dark: false },
];

const DEFAULT_CATEGORIES: Category[] = [
  { label: "Men",         icon: "🧥", slug: "Men",         color: "#dbeafe" },
  { label: "Women",       icon: "👗", slug: "Women",       color: "#fce7f3" },
  { label: "Kids",        icon: "🧒", slug: "Kids",        color: "#dcfce7" },
  { label: "Ponchos",     icon: "🌂", slug: "Ponchos",     color: "#fef9c3" },
  { label: "Accessories", icon: "🎒", slug: "Accessories", color: "#ede9fe" },
];

const DEFAULT_TRUST: TrustBadge[] = [
  { icon: "🚚", title: "Free Delivery",    sub: "Orders above ₹999" },
  { icon: "↩️",  title: "Easy Returns",     sub: "7-day hassle-free" },
  { icon: "💧", title: "100% Waterproof",  sub: "Tested & certified" },
  { icon: "💵", title: "COD Available",    sub: "Pan India" },
  { icon: "🛡️", title: "Genuine Products", sub: "Quality guaranteed" },
  { icon: "⭐", title: "50,000+ Sold",     sub: "Trusted since 2010" },
];

const DEFAULT_TESTIMONIALS: Testimonial[] = [
  { name: "Priya Sharma", city: "Mumbai",    rating: 5, avatar: "PS", text: "The raincoat survived the entire Mumbai monsoon without a single leak. Absolutely brilliant quality!", visible: true },
  { name: "Arjun Mehta",  city: "Bengaluru", rating: 5, avatar: "AM", text: "Rides a bike daily — this poncho is perfect. Covers me and my bag both. Super fast delivery too.", visible: true },
  { name: "Sneha Rao",    city: "Pune",      rating: 4, avatar: "SR", text: "Kids' raincoat set is great. My daughter loves the colour. Stitching is perfect, hood fits properly.", visible: true },
];

// ─── Sub-components ───────────────────────────────────────────────────────────

function StarRow({ rating }: { rating: number }) {
  return (
    <div style={{ display: "flex", gap: 2 }}>
      {[1,2,3,4,5].map((s) => (
        <Star key={s} size={12} fill={s <= rating ? "#F59E0B" : "none"} stroke={s <= rating ? "#F59E0B" : "#d1d5db"} />
      ))}
    </div>
  );
}

function HomeProductCard({ product }: { product: Product }) {
  const { addItem, openCart } = useCart();
  const { toggle, has }       = useWishlist();
  const img      = product.images?.[0] ?? `https://placehold.co/300x360/A8D8EA/1A2A4A?text=${encodeURIComponent(product.name)}`;
  const isWished = has(product._id);
  const discounted = product.discountPrice && product.discountPrice < product.price;
  const pct = discounted ? Math.round((1 - product.discountPrice! / product.price) * 100) : 0;

  return (
    <div style={hc.card} className="prw-home-card">
      <div style={hc.imgWrap}>
        <img src={img} alt={product.name} style={hc.img} loading="lazy" />
        {product.badge && <span style={hc.badge}>{product.badge}</span>}
        {pct > 0 && <span style={{ ...hc.badge, top: product.badge ? 40 : 10, background: "#059669" }}>{pct}% OFF</span>}
        <button
          onClick={(e) => { e.preventDefault(); toggle({ productId: product._id, name: product.name, price: product.price, image: img }); }}
          style={{ ...hc.wishBtn, color: isWished ? "#ef4444" : "#fff" }}
        >
          <Heart size={16} fill={isWished ? "#ef4444" : "none"} stroke={isWished ? "#ef4444" : "#fff"} />
        </button>
        <button
          className="prw-home-quick"
          onClick={() => { addItem({ productId: product._id, name: product.name, price: product.discountPrice ?? product.price, image: img, size: "M", quantity: 1 }); openCart(); }}
          style={hc.quickAdd}
        >
          <ShoppingCart size={13} style={{ marginRight: 5 }} /> Quick Add
        </button>
      </div>
      <div style={hc.info}>
        <p style={hc.cat}>{product.category}</p>
        <Link href={`/products/${product._id}`} style={hc.name}>{product.name}</Link>
        {product.rating != null && (
          <div style={{ display: "flex", alignItems: "center", gap: 6, margin: "4px 0" }}>
            <StarRow rating={product.rating} />
            <span style={{ fontSize: 11, color: "#9ca3af" }}>({product.reviewCount ?? 0})</span>
          </div>
        )}
        <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
          <span style={hc.price}>₹{(product.discountPrice ?? product.price).toLocaleString("en-IN")}</span>
          {discounted && <span style={hc.oldPrice}>₹{product.price.toLocaleString("en-IN")}</span>}
        </div>
      </div>
    </div>
  );
}

function HomeCardSkeleton() {
  return (
    <div style={{ ...hc.card, border: "1.5px solid #e5e7eb" }}>
      <div style={{ paddingBottom: "125%", background: "#f3f4f6", animation: "prw-home-pulse 1.4s ease-in-out infinite" }} />
      <div style={{ padding: "12px 14px", display: "flex", flexDirection: "column", gap: 8 }}>
        <div style={{ height: 10, width: "40%", background: "#e5e7eb", borderRadius: 4 }} />
        <div style={{ height: 14, background: "#e5e7eb", borderRadius: 4 }} />
        <div style={{ height: 16, width: "35%", background: "#e5e7eb", borderRadius: 4 }} />
      </div>
    </div>
  );
}

// ─── Hero Carousel ────────────────────────────────────────────────────────────

function HeroCarousel({ slides }: { slides: HeroSlide[] }) {
  const [slide,  setSlide]  = useState(0);
  const [paused, setPaused] = useState(false);
  const timerRef  = useRef<ReturnType<typeof setInterval> | null>(null);
  const touchX    = useRef(0);
  const total     = slides.length;

  const resetTimer = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      if (!paused) setSlide((s) => (s + 1) % total);
    }, 3000);
  }, [total, paused]);

  useEffect(() => {
    resetTimer();
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [resetTimer]);

  // Reset slide index if slides change and current index is out of range
  useEffect(() => { if (slide >= total) setSlide(0); }, [total, slide]);

  const goTo = (i: number) => { setSlide(i); setPaused(true); resetTimer(); setTimeout(() => setPaused(false), 6000); };
  const prev = () => goTo((slide - 1 + total) % total);
  const next = () => goTo((slide + 1) % total);

  if (!slides.length) return null;

  const sl       = slides[slide];
  const textColor = sl.dark ? "#1A2A4A" : "#fff";
  const subColor  = sl.dark ? "rgba(26,42,74,.7)" : "rgba(255,255,255,.82)";
  const dotActive = sl.dark ? "#1A2A4A" : "#fff";
  const dotInact  = sl.dark ? "rgba(26,42,74,.3)" : "rgba(255,255,255,.4)";
  const arrowBg   = sl.dark ? "rgba(26,42,74,.15)" : "rgba(255,255,255,.2)";
  const arrowBdr  = sl.dark ? "rgba(26,42,74,.25)" : "rgba(255,255,255,.35)";
  const arrowClr  = sl.dark ? "#1A2A4A" : "#fff";

  return (
    <>
      <style>{`
        .hero-banner {
          position: relative; overflow: hidden; border-radius: 12px;
          width: 100%; margin: 0 auto; padding: 0 12px;
          box-sizing: border-box; min-height: 200px; aspect-ratio: 16/9;
          display: flex; align-items: center;
        }
        @media (min-width: 768px) and (max-width: 1023px) {
          .hero-banner { margin: 12px 24px; border-radius: 12px; aspect-ratio: auto; min-height: 320px; }
        }
        @media (min-width: 1024px) {
          .hero-banner { border-radius: 0; margin: 0; aspect-ratio: auto; min-height: 520px; }
        }
        .hero-arrow-btn:hover { background: rgba(255,255,255,.35) !important; }
        .hero-dot-btn:hover { opacity: .8; }
        .hero-cta-btn:hover { opacity: .88; transform: translateY(-1px); }
      `}</style>

      <section
        className="hero-banner"
        style={{ background: sl.image ? `url(${sl.image}) center/cover` : sl.bg, transition: "background 0.55s ease" }}
        onTouchStart={(e) => { touchX.current = e.touches[0].clientX; }}
        onTouchEnd={(e) => { const diff = touchX.current - e.changedTouches[0].clientX; if (Math.abs(diff) > 48) { diff > 0 ? next() : prev(); } }}
      >
        <div style={hero.content}>
          <h1 style={{ ...hero.h1, color: textColor }}>{sl.heading}</h1>
          <p style={{ ...hero.sub, color: subColor }}>{sl.sub}</p>
          <Link href={sl.href} className="hero-cta-btn" style={{ ...hero.cta, background: sl.dark ? "#1A2A4A" : "rgba(255,255,255,.95)", color: sl.dark ? "#fff" : "#1A2A4A" }}>
            {sl.cta}
          </Link>
        </div>

        <button onClick={prev} className="hero-arrow-btn" style={{ ...hero.arrow, left: 12, background: arrowBg, borderColor: arrowBdr, color: arrowClr }} aria-label="Previous slide">
          <ChevronLeft size={20} />
        </button>
        <button onClick={next} className="hero-arrow-btn" style={{ ...hero.arrow, right: 12, background: arrowBg, borderColor: arrowBdr, color: arrowClr }} aria-label="Next slide">
          <ChevronRight size={20} />
        </button>

        <div style={hero.dots}>
          {slides.map((_, i) => (
            <button key={i} onClick={() => goTo(i)} className="hero-dot-btn"
              style={{ ...hero.dot, width: i === slide ? 24 : 8, background: i === slide ? dotActive : dotInact }}
              aria-label={`Slide ${i + 1}`}
            />
          ))}
        </div>
      </section>
    </>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function Home() {
  const { data: hpSettings } = useQuery<HomepageSettings>({
    queryKey: ["homepage-settings"],
    queryFn:  () => fetch(`${API_BASE}/homepage-settings`).then((r) => r.json()),
    staleTime: 60_000,
  });

  const { data: featuredData, isLoading: loadingFeatured } = useQuery<{ products: Product[] }>({
    queryKey: ["featured-products"],
    queryFn:  () => fetch(`${API_BASE}/products?isFeatured=true&limit=8`).then((r) => r.json()),
  });

  const { data: newData, isLoading: loadingNew } = useQuery<{ products: Product[] }>({
    queryKey: ["new-arrivals"],
    queryFn:  () => fetch(`${API_BASE}/products?sort=newest&limit=8`).then((r) => r.json()),
  });

  // ── Resolve settings with fallbacks ──────────────────────────────────────
  const s = hpSettings ?? {};

  const heroSlides   = s.heroSlides?.length   ? s.heroSlides   : DEFAULT_SLIDES;
  const categories   = s.categories?.length   ? s.categories   : DEFAULT_CATEGORIES;
  const trustBadges  = s.trustBadges?.length  ? s.trustBadges  : DEFAULT_TRUST;
  const testimonials = (s.testimonials?.length ? s.testimonials : DEFAULT_TESTIMONIALS).filter((t) => t.visible !== false);

  const announce     = s.announcementBar;
  const announceText = announce?.text    ?? "☂ Free delivery on orders above ₹999 · COD available pan India · 7-day easy returns";
  const announceBg   = announce?.bgColor   ?? "#1A2A4A";
  const announceTxt  = announce?.textColor ?? "#A8D8EA";
  const announceVis  = announce?.visible !== false;

  const bs      = s.bestSellers;
  const bsVis   = bs?.visible !== false;
  const bsHead  = bs?.heading ?? "Best Sellers";
  const bsSub   = bs?.sub     ?? "Our most loved rainwear — picked by you";

  const offer    = s.offerBanner;
  const offerVis = offer?.visible !== false;

  const na     = s.newArrivals;
  const naVis  = na?.visible !== false;
  const naHead = na?.heading ?? "New Arrivals";
  const naSub  = na?.sub     ?? "Fresh drops from the Monsoon 2026 collection";

  const story    = s.brandStory;
  const storyVis = story?.visible !== false;

  const seo        = s.seo;
  const seoTitle   = seo?.title       ?? "Prince Rainwear — Stay Dry. Stay Confident. | Buy Rainwear Online India";
  const seoDesc    = seo?.description ?? "Shop stylish waterproof raincoats, ponchos and accessories for Men, Women and Kids. Free delivery above ₹999. COD available. All India delivery.";
  const ogImage    = seo?.ogImage     || "https://www.princerainwear.in/opengraph.jpg";

  const featured    = featuredData?.products ?? [];
  const newArrivals = newData?.products ?? [];

  return (
    <div style={pg.page} className="prw-page">
      <Helmet>
        <title>{seoTitle}</title>
        <meta name="description" content={seoDesc} />
        <meta name="keywords" content="raincoat, rainwear, poncho, waterproof jacket, rain jacket India, buy raincoat online, Prince Rainwear" />
        <meta property="og:type"        content="website" />
        <meta property="og:title"       content={seoTitle} />
        <meta property="og:description" content={seoDesc} />
        <meta property="og:image"       content={ogImage} />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:card"       content="summary_large_image" />
        <meta name="twitter:title"      content={seoTitle} />
        <meta name="twitter:description" content={seoDesc} />
        <meta name="twitter:image"      content={ogImage} />
      </Helmet>

      <style>{`
        @keyframes prw-home-pulse { 0%,100%{opacity:1} 50%{opacity:.45} }
        .prw-home-card { transition: box-shadow .25s, transform .25s; }
        .prw-home-card:hover { box-shadow: 0 8px 28px rgba(26,42,74,.14); transform: translateY(-3px); }
        .prw-home-card:hover .prw-home-quick { opacity: 1 !important; }
        .prw-cat-tile:hover { transform: translateY(-4px) scale(1.04); }
        .prw-trust-card:hover { box-shadow: 0 4px 18px rgba(21,101,192,.12); border-color: #A8D8EA !important; }
        .prw-testi-card:hover { box-shadow: 0 8px 28px rgba(26,42,74,.1); }
        .prw-scroll-track::-webkit-scrollbar { height: 4px; }
        .prw-scroll-track::-webkit-scrollbar-track { background: #f1f5f9; border-radius: 4px; }
        .prw-scroll-track::-webkit-scrollbar-thumb { background: #A8D8EA; border-radius: 4px; }
      `}</style>

      <Navbar />

      {/* ── Announcement bar ── */}
      {announceVis && (
        <div style={{ ...pg.announce, background: announceBg, color: announceTxt }} className="prw-announce">
          {announceText}
        </div>
      )}

      {/* ── Hero Carousel ── */}
      <HeroCarousel slides={heroSlides} />

      {/* ── Category Tiles ── */}
      <section style={{ padding: "20px 0 8px" }}>
        <div style={pg.container}>
          <div style={pg.catRow} className="prw-cat-row">
            {categories.map((cat) => (
              <Link key={cat.slug} href={`/products?category=${cat.slug}`} className="prw-cat-tile" style={{ ...pg.catTile, textDecoration: "none" }}>
                <div style={{ ...pg.catSquare, background: cat.color }}>
                  <span style={{ fontSize: 30 }}>{cat.icon}</span>
                </div>
                <p style={pg.catLabel}>{cat.label}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ── Best Sellers ── */}
      {bsVis && (
        <section style={{ ...pg.section, background: "#f8fafc" }}>
          <div style={pg.container}>
            <div style={pg.sectionHead}>
              <div>
                <h2 style={pg.sectionTitle}>{bsHead}</h2>
                <p style={pg.sectionSub}>{bsSub}</p>
              </div>
              <Link href="/products" style={pg.viewAll}>View All →</Link>
            </div>
            <div className="prw-scroll-track" style={pg.hscroll}>
              {loadingFeatured
                ? Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} style={{ ...hc.card, minWidth: 220, flexShrink: 0, border: "1.5px solid #e5e7eb" }}>
                      <div style={{ paddingBottom: "125%", background: "#f3f4f6", animation: "prw-home-pulse 1.4s ease-in-out infinite" }} />
                      <div style={{ padding: 12 }}><div style={{ height: 12, background: "#e5e7eb", borderRadius: 4, marginBottom: 8 }} /><div style={{ height: 16, width: "50%", background: "#e5e7eb", borderRadius: 4 }} /></div>
                    </div>
                  ))
                : featured.length > 0
                  ? featured.map((p) => (
                      <div key={p._id} style={{ minWidth: 220, maxWidth: 240, flexShrink: 0 }}>
                        <HomeProductCard product={p} />
                      </div>
                    ))
                  : <p style={{ color: "#9ca3af", padding: "32px 0" }}>Products coming soon!</p>
              }
            </div>
          </div>
        </section>
      )}

      {/* ── Offer Banner Strip ── */}
      {offerVis && (
        <section style={pg.offerStrip}>
          <div style={pg.offerInner} className="prw-offer-inner">
            <div style={pg.offerLeft}>
              <span style={pg.offerPill}>{offer?.pill ?? "Limited Time"}</span>
              <h3 style={pg.offerTitle}>{offer?.title ?? "Monsoon Sale — Up to 40% Off"}</h3>
              <p style={pg.offerSub}>
                {offer?.sub
                  ? offer.sub.replace(offer.code ?? "RAIN40", "")
                  : "Use code "}
                {offer?.code && <strong style={{ color: "#fde047" }}>{offer.code}</strong>}
                {offer?.sub && offer.code && " at checkout. Valid on all orders above ₹599."}
              </p>
            </div>
            <Link href={offer?.ctaLink ?? "/products"} style={pg.offerCta}>{offer?.ctaText ?? "Shop the Sale →"}</Link>
          </div>
        </section>
      )}

      {/* ── New Arrivals Grid ── */}
      {naVis && (
        <section style={pg.section}>
          <div style={pg.container}>
            <div style={pg.sectionHead}>
              <div>
                <h2 style={pg.sectionTitle}>{naHead}</h2>
                <p style={pg.sectionSub}>{naSub}</p>
              </div>
              <Link href="/products?sort=newest" style={pg.viewAll}>See All →</Link>
            </div>
            {loadingNew ? (
              <div style={pg.grid4} className="prw-home-grid4">
                {Array.from({ length: 8 }).map((_, i) => <HomeCardSkeleton key={i} />)}
              </div>
            ) : newArrivals.length > 0 ? (
              <div style={pg.grid4} className="prw-home-grid4">
                {newArrivals.map((p) => <HomeProductCard key={p._id} product={p} />)}
              </div>
            ) : (
              <p style={{ color: "#9ca3af", padding: "32px 0", textAlign: "center" }}>New products coming soon!</p>
            )}
          </div>
        </section>
      )}

      {/* ── Brand Story ── */}
      {storyVis && (
        <section style={{ ...pg.section, background: "#f8fafc" }}>
          <div style={pg.container}>
            <div style={pg.storyGrid} className="prw-story-grid">
              <div style={pg.storyImgBlock}>
                <span style={{ fontSize: 80, display: "block", marginBottom: 16 }}>☂</span>
                <p style={{ margin: 0, fontWeight: 800, color: "#A8D8EA", letterSpacing: 2, fontSize: 13 }}>SINCE {story?.since ?? "2010"}</p>
                <p style={{ margin: "8px 0 0", fontSize: 14, color: "rgba(255,255,255,.55)", lineHeight: 1.6 }}>{Number(new Date().getFullYear()) - Number(story?.since ?? 2010)}+ years of keeping India dry</p>
              </div>
              <div>
                <span style={pg.storyPill}>Our Story</span>
                <h2 style={{ ...pg.sectionTitle, textAlign: "left", marginBottom: 12 }}>
                  {(story?.heading ?? "Born in the Rain,\nBuilt for India").split("\n").map((line, i, arr) => (
                    <span key={i}>{line}{i < arr.length - 1 && <br />}</span>
                  ))}
                </h2>
                <p style={pg.storyPara}>{story?.para1 ?? "Prince Rainwear was founded in 2010 with one mission — give every Indian the confidence to face the monsoon without worry."}</p>
                <p style={pg.storyPara}>{story?.para2 ?? "From Mumbai's busy streets to Assam's tea gardens, every product is field-tested in the harshest monsoon conditions before it reaches you."}</p>
                <div style={pg.storyStats}>
                  {[
                    [story?.stat1val ?? "15+",  story?.stat1label ?? "Years of trust"],
                    [story?.stat2val ?? "50K+", story?.stat2label ?? "Happy customers"],
                    [story?.stat3val ?? "500+", story?.stat3label ?? "Product variants"],
                  ].map(([v, l]) => (
                    <div key={l} style={pg.storyStat}>
                      <strong style={{ fontSize: 26, color: "#1565C0" }}>{v}</strong>
                      <span style={{ fontSize: 12, color: "#6b7280" }}>{l}</span>
                    </div>
                  ))}
                </div>
                <Link href="/products" style={pg.storyCta}>Explore All Products →</Link>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ── Trust Badges ── */}
      <section style={{ padding: "40px 0", background: "#fff" }}>
        <div style={pg.container}>
          <div style={pg.trustGrid} className="prw-trust-grid">
            {trustBadges.map((b) => (
              <div key={b.title} className="prw-trust-card" style={pg.trustCard}>
                <span style={{ fontSize: 28 }}>{b.icon}</span>
                <div>
                  <p style={{ margin: 0, fontWeight: 700, fontSize: 14, color: "#1A2A4A" }}>{b.title}</p>
                  <p style={{ margin: 0, fontSize: 12, color: "#6b7280" }}>{b.sub}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Testimonials ── */}
      {testimonials.length > 0 && (
        <section style={{ ...pg.section, background: "#f8fafc" }}>
          <div style={pg.container}>
            <h2 style={pg.sectionTitle}>What Our Customers Say</h2>
            <p style={{ ...pg.sectionSub, marginBottom: 32 }}>Real reviews from real monsoon survivors</p>
            <div style={pg.testiGrid} className="prw-testi-grid">
              {testimonials.map((t) => (
                <div key={t.name} className="prw-testi-card" style={pg.testiCard}>
                  <StarRow rating={t.rating} />
                  <p style={pg.testiText}>"{t.text}"</p>
                  <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    <div style={pg.testiAvatar}>{t.avatar}</div>
                    <div>
                      <p style={{ margin: 0, fontWeight: 700, fontSize: 14, color: "#1A2A4A" }}>{t.name}</p>
                      <p style={{ margin: 0, fontSize: 12, color: "#9ca3af" }}>{t.city}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      <Footer />
    </div>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────

const pg: Record<string, React.CSSProperties> = {
  page:      { fontFamily: "'DM Sans', sans-serif", color: "#1A2A4A", minHeight: "100vh", background: "#fff" },
  announce:  { textAlign: "center", fontSize: 12, fontWeight: 600, padding: "9px 16px", letterSpacing: "0.3px" },

  section:    { padding: "56px 0" },
  container:  { maxWidth: 1280, margin: "0 auto", padding: "0 24px" },
  sectionHead:{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 28 },
  sectionTitle:{ fontFamily: "'Playfair Display', serif", fontSize: 30, fontWeight: 700, margin: 0, color: "#1A2A4A", textAlign: "center" as const },
  sectionSub: { fontSize: 14, color: "#6b7280", margin: "4px 0 0", textAlign: "center" as const },
  viewAll:    { fontSize: 14, fontWeight: 700, color: "#1565C0", textDecoration: "none", whiteSpace: "nowrap" as const, flexShrink: 0 },

  catRow:    { display: "flex", gap: 16, overflowX: "auto" as const, flexWrap: "nowrap" as const, paddingBottom: 8, scrollbarWidth: "none" as const },
  catTile:   { display: "flex", flexDirection: "column" as const, alignItems: "center", gap: 8, cursor: "pointer", transition: "transform .25s", flexShrink: 0 },
  catSquare: { width: 80, height: 80, borderRadius: 16, display: "flex", alignItems: "center", justifyContent: "center", transition: "transform .2s" },
  catLabel:  { margin: 0, fontWeight: 600, fontSize: 12, color: "#1A2A4A", textAlign: "center" as const, whiteSpace: "nowrap" as const },

  hscroll:   { display: "flex", gap: 16, overflowX: "auto" as const, paddingBottom: 12, scrollbarWidth: "thin" as const },
  grid4:     { display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 18 },

  offerStrip: { background: "linear-gradient(135deg, #1A2A4A 0%, #1565C0 100%)", padding: "40px 0" },
  offerInner: { maxWidth: 1280, margin: "0 auto", padding: "0 24px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 24, flexWrap: "wrap" as const },
  offerLeft:  {},
  offerPill:  { fontSize: 11, fontWeight: 800, color: "#fde047", background: "rgba(253,224,71,.15)", padding: "3px 10px", borderRadius: 20, letterSpacing: "1px", textTransform: "uppercase" as const },
  offerTitle: { fontFamily: "'Playfair Display', serif", fontSize: 26, fontWeight: 700, color: "#fff", margin: "8px 0 6px" },
  offerSub:   { fontSize: 14, color: "rgba(255,255,255,.7)", margin: 0 },
  offerCta:   { flexShrink: 0, padding: "14px 28px", background: "#fff", color: "#1A2A4A", borderRadius: 8, fontWeight: 800, fontSize: 14, textDecoration: "none" },

  storyGrid:     { display: "grid", gridTemplateColumns: "360px 1fr", gap: 56, alignItems: "center" },
  storyImgBlock: { background: "linear-gradient(145deg, #1A2A4A 0%, #0f172a 100%)", borderRadius: 20, padding: "52px 40px", textAlign: "center" as const, color: "#fff" },
  storyPill:     { fontSize: 11, fontWeight: 800, background: "#EFF6FF", color: "#1565C0", padding: "4px 12px", borderRadius: 20, letterSpacing: "1px", textTransform: "uppercase" as const, marginBottom: 12, display: "inline-block" },
  storyPara:     { fontSize: 14, color: "#4b5563", lineHeight: 1.75, margin: "0 0 14px" },
  storyStats:    { display: "flex", gap: 28, margin: "24px 0" },
  storyStat:     { display: "flex", flexDirection: "column" as const, gap: 2 },
  storyCta:      { display: "inline-block", padding: "12px 24px", background: "#1565C0", color: "#fff", borderRadius: 8, fontWeight: 700, fontSize: 14, textDecoration: "none", marginTop: 4 },

  trustGrid:     { display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 16 },
  trustCard:     { display: "flex", flexDirection: "column" as const, alignItems: "center", gap: 10, padding: "20px 12px", border: "1.5px solid #e5e7eb", borderRadius: 12, textAlign: "center" as const, transition: "all .2s", cursor: "default" },

  testiGrid:     { display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 20 },
  testiCard:     { background: "#fff", borderRadius: 14, padding: "24px", border: "1.5px solid #e5e7eb", display: "flex", flexDirection: "column" as const, gap: 14, transition: "box-shadow .25s" },
  testiText:     { fontSize: 14, color: "#374151", lineHeight: 1.7, margin: 0, flex: 1 },
  testiAvatar:   { width: 40, height: 40, borderRadius: "50%", background: "#A8D8EA", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: 13, color: "#1A2A4A", flexShrink: 0 },
};

const hero: Record<string, React.CSSProperties> = {
  content: { position: "relative", zIndex: 2, width: "100%", padding: "40px 28px", textAlign: "center" as const },
  h1:      { fontFamily: "'Playfair Display', serif", fontSize: "clamp(24px, 5vw, 56px)", fontWeight: 900, margin: "0 0 12px", lineHeight: 1.15 },
  sub:     { fontSize: "clamp(13px, 2vw, 17px)", margin: "0 0 28px", lineHeight: 1.6 },
  cta:     { display: "inline-block", padding: "13px 32px", borderRadius: 8, fontWeight: 800, fontSize: 15, textDecoration: "none", transition: "opacity .2s, transform .2s" },
  arrow:   { position: "absolute", top: "50%", transform: "translateY(-50%)", zIndex: 3, border: "1.5px solid", borderRadius: "50%", width: 40, height: 40, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", transition: "background .2s", backdropFilter: "blur(4px)" },
  dots:    { position: "absolute", bottom: 14, left: "50%", transform: "translateX(-50%)", display: "flex", gap: 6, zIndex: 3 },
  dot:     { height: 8, borderRadius: 8, border: "none", cursor: "pointer", padding: 0, transition: "all .35s ease" },
};

const hc: Record<string, React.CSSProperties> = {
  card:    { background: "#fff", borderRadius: 12, overflow: "hidden", border: "1.5px solid #e5e7eb", position: "relative" },
  imgWrap: { position: "relative", paddingBottom: "125%", background: "#f3f4f6", overflow: "hidden" },
  img:     { position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", transition: "transform .4s" },
  badge:   { position: "absolute", top: 10, left: 10, background: "#1565C0", color: "#fff", fontSize: 10, fontWeight: 700, padding: "3px 8px", borderRadius: 20, zIndex: 2 },
  wishBtn: { position: "absolute", top: 10, right: 10, width: 30, height: 30, background: "rgba(0,0,0,.35)", border: "none", borderRadius: "50%", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 2, backdropFilter: "blur(4px)", transition: "background .2s" },
  quickAdd:{ position: "absolute", bottom: 0, left: 0, right: 0, background: "rgba(26,42,74,.92)", color: "#fff", border: "none", padding: "11px 0", cursor: "pointer", fontSize: 12, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", opacity: 0, transition: "opacity .25s", fontFamily: "'DM Sans', sans-serif" },
  info:    { padding: "12px 14px 16px" },
  cat:     { margin: "0 0 3px", fontSize: 10, color: "#9ca3af", fontWeight: 700, textTransform: "uppercase" as const, letterSpacing: "0.6px" },
  name:    { display: "block", margin: "0 0 6px", fontWeight: 700, fontSize: 14, color: "#1A2A4A", lineHeight: 1.3, textDecoration: "none" },
  price:   { fontWeight: 800, fontSize: 16, color: "#1565C0" },
  oldPrice:{ fontSize: 12, color: "#9ca3af", textDecoration: "line-through" },
};
