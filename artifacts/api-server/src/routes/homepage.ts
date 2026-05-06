import { Router } from "express";
import { HomepageSettings } from "../models/HomepageSettings";
import { protect, adminOnly } from "../middlewares/auth";

const router = Router();

const SEED_DATA = {
  _key: "singleton",
  announcementBar: {
    text: "☂ Free delivery on orders above ₹999 · COD available pan India · 7-day easy returns",
    bgColor: "#1A2A4A", textColor: "#A8D8EA", visible: true,
  },
  heroSlides: [
    { bg: "#1A2A4A", heading: "Stay Dry. Stay Confident.", sub: "New Monsoon Collection 2026", cta: "Shop Now", href: "/products", dark: false },
    { bg: "#A8D8EA", heading: "Men's Rainwear", sub: "Stylish & 100% Waterproof", cta: "Shop Men", href: "/products?category=Men", dark: true },
    { bg: "#1565C0", heading: "Women's Collection", sub: "Rain Ready. Always Stylish.", cta: "Shop Women", href: "/products?category=Women", dark: false },
    { bg: "#2E7D32", heading: "Kids Rainwear", sub: "Keep Your Little Ones Dry", cta: "Shop Kids", href: "/products?category=Kids", dark: false },
    { bg: "#4A148C", heading: "Ponchos & Accessories", sub: "Lightweight. Easy to Carry.", cta: "Explore Now", href: "/products?category=Ponchos", dark: false },
  ],
  categories: [
    { label: "Men", icon: "🧥", slug: "Men", color: "#dbeafe" },
    { label: "Women", icon: "👗", slug: "Women", color: "#fce7f3" },
    { label: "Kids", icon: "🧒", slug: "Kids", color: "#dcfce7" },
    { label: "Ponchos", icon: "🌂", slug: "Ponchos", color: "#fef9c3" },
    { label: "Accessories", icon: "🎒", slug: "Accessories", color: "#ede9fe" },
  ],
  bestSellers:  { heading: "Best Sellers", sub: "Our most loved rainwear — picked by you", visible: true },
  offerBanner:  { pill: "Limited Time", title: "Monsoon Sale — Up to 40% Off", sub: "Use code RAIN40 at checkout. Valid on all orders above ₹599.", code: "RAIN40", ctaText: "Shop the Sale →", ctaLink: "/products", visible: true },
  newArrivals:  { heading: "New Arrivals", sub: "Fresh drops from the Monsoon 2026 collection", visible: true },
  brandStory: {
    heading: "Born in the Rain,\nBuilt for India",
    para1: "Prince Rainwear was founded in 2010 with one mission — give every Indian the confidence to face the monsoon without worry. Our rainwear is designed for Indian weather, Indian body types, and Indian budgets.",
    para2: "From Mumbai's busy streets to Assam's tea gardens, every product is field-tested in the harshest monsoon conditions before it reaches you.",
    since: "2010",
    stat1val: "15+", stat1label: "Years of trust",
    stat2val: "50K+", stat2label: "Happy customers",
    stat3val: "500+", stat3label: "Product variants",
    visible: true,
  },
  trustBadges: [
    { icon: "🚚", title: "Free Delivery",    sub: "Orders above ₹999" },
    { icon: "↩️",  title: "Easy Returns",     sub: "7-day hassle-free" },
    { icon: "💧", title: "100% Waterproof",  sub: "Tested & certified" },
    { icon: "💵", title: "COD Available",    sub: "Pan India" },
    { icon: "🛡️", title: "Genuine Products", sub: "Quality guaranteed" },
    { icon: "⭐", title: "50,000+ Sold",     sub: "Trusted since 2010" },
  ],
  testimonials: [
    { name: "Priya Sharma", city: "Mumbai",    rating: 5, avatar: "PS", text: "The raincoat survived the entire Mumbai monsoon without a single leak. Absolutely brilliant quality!", visible: true },
    { name: "Arjun Mehta",  city: "Bengaluru", rating: 5, avatar: "AM", text: "Rides a bike daily — this poncho is perfect. Covers me and my bag both. Super fast delivery too.", visible: true },
    { name: "Sneha Rao",    city: "Pune",      rating: 4, avatar: "SR", text: "Kids' raincoat set is great. My daughter loves the colour. Stitching is perfect, hood fits properly.", visible: true },
  ],
  seo: {
    title: "Prince Rainwear — Stay Dry. Stay Confident. | Buy Rainwear Online India",
    description: "Shop stylish waterproof raincoats, ponchos and accessories for Men, Women and Kids. Free delivery above ₹999. COD available. All India delivery.",
    ogImage: "",
  },
  footer: {
    about: "India's most trusted rainwear brand since 2010. Stylish, affordable, and 100% waterproof.",
    whatsapp: "917000000000", instagram: "", facebook: "",
    copyright: "© 2026 Prince Rainwear. All rights reserved.",
  },
};

router.get("/", async (req, res) => {
  try {
    let doc = await HomepageSettings.findOne({ _key: "singleton" }).lean();
    if (!doc) {
      doc = (await HomepageSettings.create(SEED_DATA)).toObject();
    }
    res.json(doc);
  } catch (err) {
    req.log?.error({ err }, "homepage-settings GET error");
    res.status(500).json({ message: "Failed to load homepage settings" });
  }
});

router.put("/", protect, adminOnly, async (req, res) => {
  try {
    const doc = await HomepageSettings.findOneAndUpdate(
      { _key: "singleton" },
      { $set: req.body },
      { new: true, upsert: true, runValidators: false },
    );
    res.json(doc);
  } catch (err) {
    req.log?.error({ err }, "homepage-settings PUT error");
    res.status(500).json({ message: "Failed to save homepage settings" });
  }
});

export default router;
