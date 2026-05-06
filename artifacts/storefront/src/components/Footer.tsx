import { Link } from "wouter";
import { FaInstagram, FaFacebook, FaYoutube } from "react-icons/fa";

const PHONE = "919876543210";

export default function Footer() {
  return (
    <footer style={f.footer}>
      <div style={f.container}>
        <div style={f.grid}>

          {/* Col 1 — Brand */}
          <div>
            <div style={f.logoWrap}>
              <span style={{ fontSize: 28 }}>☂</span>
              <div>
                <p style={f.logoText}>PRINCE RAINWEAR</p>
                <p style={f.logoSub}>Stay Dry. Stay Confident.</p>
              </div>
            </div>
            <p style={f.brandText}>
              Premium monsoon-ready rainwear for the whole family. Trusted by 50,000+ customers across India since 2010.
            </p>
            <div style={f.socialRow}>
              <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" style={f.socialBtn} aria-label="Instagram">
                <FaInstagram size={18} />
              </a>
              <a href="https://facebook.com" target="_blank" rel="noopener noreferrer" style={f.socialBtn} aria-label="Facebook">
                <FaFacebook size={18} />
              </a>
              <a href="https://youtube.com" target="_blank" rel="noopener noreferrer" style={f.socialBtn} aria-label="YouTube">
                <FaYoutube size={18} />
              </a>
            </div>
          </div>

          {/* Col 2 — Quick Links */}
          <div>
            <h4 style={f.colHead}>Quick Links</h4>
            <div style={f.linkCol}>
              {[
                { label: "Men's Rainwear",   href: "/products?category=Men"   },
                { label: "Women's Rainwear", href: "/products?category=Women" },
                { label: "Kids' Rainwear",   href: "/products?category=Kids"  },
                { label: "Ponchos",          href: "/products?category=Ponchos" },
                { label: "Accessories",      href: "/products?category=Accessories" },
                { label: "New Arrivals",     href: "/products?sort=newest" },
                { label: "Sale",             href: "/products" },
              ].map((l) => (
                <Link key={l.label} href={l.href} style={f.link}>{l.label}</Link>
              ))}
            </div>
          </div>

          {/* Col 3 — Customer Support */}
          <div>
            <h4 style={f.colHead}>Customer Support</h4>
            <div style={f.linkCol}>
              {[
                { label: "Track Your Order",  href: "/" },
                { label: "Return Policy",     href: "/" },
                { label: "Size Guide",        href: "/" },
                { label: "FAQs",              href: "/" },
                { label: "Shipping Info",     href: "/" },
                { label: "Contact Us",        href: "/" },
                { label: "Influencer Login",  href: "/influencer/login" },
              ].map((l) => (
                <Link key={l.label} href={l.href} style={f.link}>{l.label}</Link>
              ))}
            </div>
          </div>

          {/* Col 4 — Connect */}
          <div>
            <h4 style={f.colHead}>Connect with Us</h4>
            <p style={f.connectText}>We'd love to hear from you. Reach us on any of these channels.</p>
            <div style={f.contactList}>
              <a href={`https://wa.me/${PHONE}?text=Hi%20Prince%20Rainwear!`} target="_blank" rel="noopener noreferrer" style={f.contactItem}>
                <span style={{ ...f.contactIcon, background: "#dcfce7", color: "#15803d" }}>💬</span>
                <div>
                  <p style={f.contactLabel}>WhatsApp</p>
                  <p style={f.contactVal}>+91 98765 43210</p>
                </div>
              </a>
              <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" style={f.contactItem}>
                <span style={{ ...f.contactIcon, background: "#fce7f3", color: "#be185d" }}>📸</span>
                <div>
                  <p style={f.contactLabel}>Instagram</p>
                  <p style={f.contactVal}>@princerainwear</p>
                </div>
              </a>
              <a href="https://facebook.com" target="_blank" rel="noopener noreferrer" style={f.contactItem}>
                <span style={{ ...f.contactIcon, background: "#dbeafe", color: "#1d4ed8" }}>📘</span>
                <div>
                  <p style={f.contactLabel}>Facebook</p>
                  <p style={f.contactVal}>Prince Rainwear</p>
                </div>
              </a>
            </div>
          </div>

        </div>
      </div>

      {/* Bottom bar */}
      <div style={f.bottomBar}>
        <div style={f.bottomInner}>
          <p style={f.copyright}>© {new Date().getFullYear()} Prince Rainwear. All rights reserved.</p>
          <div style={f.payIcons}>
            {["Visa", "Mastercard", "UPI", "Paytm", "GPay", "COD"].map((p) => (
              <span key={p} style={f.payIcon}>{p}</span>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}

const f: Record<string, React.CSSProperties> = {
  footer:     { background: "#1A2A4A", color: "#fff", fontFamily: "'DM Sans', sans-serif", marginTop: 0 },
  container:  { maxWidth: 1280, margin: "0 auto", padding: "52px 24px 40px" },
  grid:       { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 40 },

  logoWrap:   { display: "flex", alignItems: "center", gap: 12, marginBottom: 14 },
  logoText:   { margin: 0, fontWeight: 800, fontSize: 13, letterSpacing: "1.5px" },
  logoSub:    { margin: 0, fontSize: 10, color: "#A8D8EA", letterSpacing: "0.8px" },
  brandText:  { fontSize: 13, color: "rgba(255,255,255,.55)", lineHeight: 1.7, margin: "0 0 18px" },
  socialRow:  { display: "flex", gap: 10 },
  socialBtn:  { width: 34, height: 34, borderRadius: "50%", background: "rgba(255,255,255,.1)", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", textDecoration: "none", transition: "background .2s" },

  colHead:    { margin: "0 0 16px", fontSize: 13, fontWeight: 700, textTransform: "uppercase", letterSpacing: "1px", color: "#A8D8EA" },
  linkCol:    { display: "flex", flexDirection: "column", gap: 10 },
  link:       { fontSize: 13, color: "rgba(255,255,255,.6)", textDecoration: "none", lineHeight: 1.4, transition: "color .15s" },

  connectText: { fontSize: 13, color: "rgba(255,255,255,.5)", lineHeight: 1.6, margin: "0 0 16px" },
  contactList: { display: "flex", flexDirection: "column", gap: 12 },
  contactItem: { display: "flex", gap: 10, alignItems: "center", textDecoration: "none" },
  contactIcon: { width: 32, height: 32, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15, flexShrink: 0 },
  contactLabel:{ margin: 0, fontSize: 11, color: "rgba(255,255,255,.45)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.5px" },
  contactVal:  { margin: 0, fontSize: 13, color: "rgba(255,255,255,.8)", fontWeight: 600 },

  bottomBar:   { borderTop: "1px solid rgba(255,255,255,.1)", padding: "16px 24px" },
  bottomInner: { maxWidth: 1280, margin: "0 auto", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 },
  copyright:   { margin: 0, fontSize: 12, color: "rgba(255,255,255,.4)" },
  payIcons:    { display: "flex", flexWrap: "wrap", gap: 6 },
  payIcon:     { fontSize: 11, padding: "3px 8px", border: "1px solid rgba(255,255,255,.15)", borderRadius: 4, color: "rgba(255,255,255,.5)", fontWeight: 600 },
};
