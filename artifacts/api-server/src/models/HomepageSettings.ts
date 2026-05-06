import mongoose from "mongoose";

const HeroSlideSchema = new mongoose.Schema(
  { bg: String, heading: String, sub: String, cta: String, href: String, dark: Boolean, image: String },
  { _id: true },
);

const CategorySchema = new mongoose.Schema(
  { label: String, icon: String, slug: String, color: String },
  { _id: true },
);

const TrustBadgeSchema = new mongoose.Schema(
  { icon: String, title: String, sub: String },
  { _id: true },
);

const TestimonialSchema = new mongoose.Schema(
  { name: String, city: String, rating: { type: Number, default: 5 }, avatar: String, text: String, visible: { type: Boolean, default: true } },
  { _id: true },
);

const HomepageSettingsSchema = new mongoose.Schema(
  {
    _key: { type: String, default: "singleton", unique: true },

    announcementBar: {
      text:      { type: String, default: "☂ Free delivery on orders above ₹999 · COD available pan India · 7-day easy returns" },
      bgColor:   { type: String, default: "#1A2A4A" },
      textColor: { type: String, default: "#A8D8EA" },
      visible:   { type: Boolean, default: true },
    },

    heroSlides: { type: [HeroSlideSchema], default: [] },
    categories: { type: [CategorySchema], default: [] },

    bestSellers: {
      heading: { type: String, default: "Best Sellers" },
      sub:     { type: String, default: "Our most loved rainwear — picked by you" },
      visible: { type: Boolean, default: true },
    },

    offerBanner: {
      pill:    { type: String, default: "Limited Time" },
      title:   { type: String, default: "Monsoon Sale — Up to 40% Off" },
      sub:     { type: String, default: "Use code RAIN40 at checkout. Valid on all orders above ₹599." },
      code:    { type: String, default: "RAIN40" },
      ctaText: { type: String, default: "Shop the Sale →" },
      ctaLink: { type: String, default: "/products" },
      visible: { type: Boolean, default: true },
    },

    newArrivals: {
      heading: { type: String, default: "New Arrivals" },
      sub:     { type: String, default: "Fresh drops from the Monsoon 2026 collection" },
      visible: { type: Boolean, default: true },
    },

    brandStory: {
      heading:    { type: String, default: "Born in the Rain,\nBuilt for India" },
      para1:      { type: String, default: "Prince Rainwear was founded in 2010 with one mission — give every Indian the confidence to face the monsoon without worry. Our rainwear is designed for Indian weather, Indian body types, and Indian budgets." },
      para2:      { type: String, default: "From Mumbai's busy streets to Assam's tea gardens, every product is field-tested in the harshest monsoon conditions before it reaches you." },
      since:      { type: String, default: "2010" },
      stat1val:   { type: String, default: "15+" }, stat1label: { type: String, default: "Years of trust" },
      stat2val:   { type: String, default: "50K+" }, stat2label: { type: String, default: "Happy customers" },
      stat3val:   { type: String, default: "500+" }, stat3label: { type: String, default: "Product variants" },
      visible:    { type: Boolean, default: true },
    },

    trustBadges:  { type: [TrustBadgeSchema], default: [] },
    testimonials: { type: [TestimonialSchema], default: [] },

    seo: {
      title:       { type: String, default: "Prince Rainwear — Stay Dry. Stay Confident. | Buy Rainwear Online India" },
      description: { type: String, default: "Shop stylish waterproof raincoats, ponchos and accessories for Men, Women and Kids. Free delivery above ₹999. COD available. All India delivery." },
      ogImage:     String,
    },

    footer: {
      about:     { type: String, default: "India's most trusted rainwear brand since 2010. Stylish, affordable, and 100% waterproof." },
      whatsapp:  { type: String, default: "917000000000" },
      instagram: String,
      facebook:  String,
      copyright: { type: String, default: "© 2026 Prince Rainwear. All rights reserved." },
    },
  },
  { timestamps: true },
);

export const HomepageSettings = mongoose.model("HomepageSettings", HomepageSettingsSchema);
